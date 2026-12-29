Pod::Spec.new do |s|
  s.name           = 'CryDetector'
  s.version        = '1.0.0'
  s.summary        = 'On-device baby cry detection'
  s.description    = 'Classifies microphone audio with the SoundAnalysis framework'
  s.author         = ''
  s.homepage       = 'https://github.com/alexandrursu/react-native-whitenoise'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'AVFoundation', 'SoundAnalysis'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
