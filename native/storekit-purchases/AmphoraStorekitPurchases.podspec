Pod::Spec.new do |s|
  s.name = 'AmphoraStorekitPurchases'
  s.version = '1.0.0'
  s.summary = "Amphora Flight's in-app purchases over StoreKit 2"
  s.license = 'UNLICENSED'
  s.homepage = 'https://ag47stack.github.io/amphoraflight/'
  s.author = 'Amphora Flight'
  s.source = { :git => 'https://github.com/ag47stack/amphoraflight.git', :tag => s.version.to_s }
  s.source_files = 'ios/Sources/**/*.swift'
  s.ios.deployment_target = '15.0'
  s.dependency 'Capacitor'
  s.swift_version = '5.9'
end
