#!/usr/bin/env python3
"""App Store signing for the GitHub Actions build (no Mac, no registered devices).

  ci-signing.py create <workdir>   Removes what earlier CI runs made, then makes an Apple Distribution
                                   certificate and an App Store provisioning profile through the App
                                   Store Connect API. Writes key.pem, cert.cer and profile.mobileprovision
                                   to <workdir> and prints PROFILE_NAME=... for GITHUB_ENV.

Everything it makes is named "Amphora Flight CI ...", and it only ever deletes profiles with that name
and the certificates those profiles use, so nothing made by hand is touched. The previous run's
certificate stays until the next run, so a build still being processed is never affected.

Needs: APPSTORE_KEY_ID, APPSTORE_ISSUER_ID, APPSTORE_P8_PATH, BUNDLE_ID, RUN_NUMBER; pip: pyjwt cryptography.
"""
import base64, json, os, sys, time, urllib.error, urllib.parse, urllib.request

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


def tidy():
    profiles = call("GET", f"/profiles?filter[name]={urllib.parse.quote(PREFIX)}&include=certificates&limit=200")
    for p in profiles.get("data", []):
        if not p["attributes"]["name"].startswith(PREFIX):
            continue
        certs = [c["id"] for c in p.get("relationships", {}).get("certificates", {}).get("data", [])]
        print("Removing earlier CI profile", p["attributes"]["name"])
        call("DELETE", f"/profiles/{p['id']}")
        for cid in certs:
            print("Revoking earlier CI certificate", cid)
            call("DELETE", f"/certificates/{cid}")


def create(workdir):
    tidy()
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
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
