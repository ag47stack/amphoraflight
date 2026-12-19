#!/usr/bin/env python3
"""App Store signing for the GitHub Actions build (no Mac, no registered devices).

  ci-signing.py create <workdir>   Finds (or, the first time and once a year, makes) the CI's Apple
                                   Distribution certificate, makes a fresh App Store provisioning profile
                                   through the App Store Connect API, writes key.pem, cert.cer and
                                   profile.mobileprovision to <workdir> and prints PROFILE_NAME=... for GITHUB_ENV.

One certificate is kept and reused. Its private key is not stored anywhere: it is worked out the same way on
every run from the App Store Connect key (already a GitHub secret), so the certificate made on one run can be
used again on the next. Certificates are only revoked when a new one has to be made (none matches the key, or
it expires within 30 days), so Apple's "Certificate Revoked" email no longer arrives on every build.

Everything it makes is named "Amphora Flight CI ...", and it only ever deletes profiles with that name and
revokes certificates those profiles used, so nothing made by hand is touched.

Needs: APPSTORE_KEY_ID, APPSTORE_ISSUER_ID, APPSTORE_P8_PATH, BUNDLE_ID, RUN_NUMBER; pip: pyjwt cryptography.
"""
import base64, datetime, hashlib, hmac, json, os, sys, time, urllib.error, urllib.parse, urllib.request

import jwt
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID

API = "https://api.appstoreconnect.apple.com/v1"
PREFIX = "Amphora Flight CI"


def token():
    key = open(os.environ["APPSTORE_P8_PATH"]).read()
    now = int(time.time())
    return jwt.encode({"iss": os.environ["APPSTORE_ISSUER_ID"], "iat": now, "exp": now + 900, "aud": "appstoreconnect-v1"},
                      key, algorithm="ES256", headers={"kid": os.environ["APPSTORE_KEY_ID"], "typ": "JWT"})


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": "Bearer " + token(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")
        print(f"::error::App Store Connect {method} {path.split('?')[0]} failed ({e.code}): {detail[:800]}")
        raise SystemExit(1)


def derived_key():
    """The CI certificate's RSA key, worked out from the App Store Connect key: the same on every run, and
    as secret as that key (anyone holding it could make certificates anyway)."""
    p8 = serialization.load_pem_private_key(open(os.environ["APPSTORE_P8_PATH"], "rb").read(), password=None)
    seed = hmac.new(p8.private_numbers().private_value.to_bytes(32, "big"), b"amphora-flight-ci-distribution-key-v1",
                    hashlib.sha256).digest()
    counter = [0]

    def rand_bits(bits):
        out = b""
        while len(out) * 8 < bits:
            counter[0] += 1
            out += hashlib.sha256(seed + counter[0].to_bytes(8, "big")).digest()
        return int.from_bytes(out, "big") >> (len(out) * 8 - bits)

    small = [p for p in range(3, 2000, 2) if all(p % d for d in range(3, int(p ** .5) + 1, 2))]

    def probable_prime(n):
        if any(n % p == 0 for p in small):
            return False
        d, r = n - 1, 0
        while d % 2 == 0:
            d, r = d // 2, r + 1
        for _ in range(40):
            a = 2 + rand_bits(1024) % (n - 3)
            x = pow(a, d, n)
            if x in (1, n - 1):
                continue
            for _ in range(r - 1):
                x = pow(x, 2, n)
                if x == n - 1:
                    break
            else:
                return False
        return True

    e = 65537

    def prime():
        while True:
            c = rand_bits(1024) | (3 << 1022) | 1
            if (c - 1) % e and probable_prime(c):
                return c

    p, q = prime(), prime()
    if p < q:
        p, q = q, p
    d = pow(e, -1, (p - 1) * (q - 1))
    pub = rsa.RSAPublicNumbers(e, p * q)
    return rsa.RSAPrivateNumbers(p, q, d, rsa.rsa_crt_dmp1(d, p), rsa.rsa_crt_dmq1(d, q), rsa.rsa_crt_iqmp(p, q), pub).private_key()


def spki(public_key):
    return public_key.public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)


def find_cert(key):
    """The Distribution certificate made from our key, if it exists and has more than 30 days left."""
    want = spki(key.public_key())
    certs = call("GET", "/certificates?filter[certificateType]=DISTRIBUTION&limit=200").get("data", [])
    soon = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=30)
    for c in certs:
        content = c["attributes"].get("certificateContent")
        if not content:
            continue
        x = x509.load_der_x509_certificate(base64.b64decode(content))
        if spki(x.public_key()) == want and x.not_valid_after_utc > soon:
            return c, x
    return None, None


def tidy(keep_cert=None, revoke=True):
    """Deletes earlier CI profiles; revokes the certificates they used, except the one being kept."""
    profiles = call("GET", f"/profiles?filter[name]={urllib.parse.quote(PREFIX)}&include=certificates&limit=200")
    for p in profiles.get("data", []):
        if not p["attributes"]["name"].startswith(PREFIX):
            continue
        certs = [c["id"] for c in p.get("relationships", {}).get("certificates", {}).get("data", [])]
        print("Removing earlier CI profile", p["attributes"]["name"])
        call("DELETE", f"/profiles/{p['id']}")
        for cid in certs:
            if revoke and cid != keep_cert:
                print("Revoking earlier CI certificate", cid)
                call("DELETE", f"/certificates/{cid}")


def create(workdir):
    key = derived_key()
    cert, x = find_cert(key)
    if cert:
        print("Reusing certificate", cert["id"], "expires", x.not_valid_after_utc.date())
        tidy(keep_cert=cert["id"])
    else:
        tidy()   # makes room: Apple allows only a few Distribution certificates
        csr = (x509.CertificateSigningRequestBuilder()
               .subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, PREFIX)]))
               .sign(key, hashes.SHA256()))
        csr_pem = csr.public_bytes(serialization.Encoding.PEM).decode()
        cert = call("POST", "/certificates", {"data": {"type": "certificates", "attributes": {
            "certificateType": "DISTRIBUTION", "csrContent": csr_pem}}})["data"]
        print("Made certificate", cert["id"], cert["attributes"].get("name"), "expires", cert["attributes"].get("expirationDate"))
    with open(os.path.join(workdir, "key.pem"), "wb") as f:
        f.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL,
                                  serialization.NoEncryption()))
    with open(os.path.join(workdir, "cert.cer"), "wb") as f:
        f.write(base64.b64decode(cert["attributes"]["certificateContent"]))

    bundle = os.environ["BUNDLE_ID"]
    ids = [b for b in call("GET", f"/bundleIds?filter[identifier]={bundle}&limit=200").get("data", [])
           if b["attributes"]["identifier"] == bundle]
    if not ids:
        print(f"::error::No App ID {bundle} in the developer account")
        raise SystemExit(1)
    name = f"{PREFIX} {os.environ.get('RUN_NUMBER', '0')}"
    prof = call("POST", "/profiles", {"data": {"type": "profiles", "attributes": {"name": name, "profileType": "IOS_APP_STORE"},
        "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": ids[0]["id"]}},
                          "certificates": {"data": [{"type": "certificates", "id": cert["id"]}]}}}})["data"]
    with open(os.path.join(workdir, "profile.mobileprovision"), "wb") as f:
        f.write(base64.b64decode(prof["attributes"]["profileContent"]))
    print("Made App Store profile", name, prof["attributes"].get("uuid"))
    print(f"PROFILE_NAME={name}")
    print(f"PROFILE_UUID={prof['attributes'].get('uuid')}")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] != "create":
        print(__doc__)
        raise SystemExit(2)
    create(sys.argv[2])
