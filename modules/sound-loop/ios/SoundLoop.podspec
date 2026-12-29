Pod::Spec.new do |s|
  s.name           = 'SoundLoop'
  s.version        = '1.0.0'
  s.summary        = 'Seamless loops from any audio file'
  s.description    = 'Blends the end of a sound into its start and evens out its volume'
  s.author         = ''
  s.homepage       = 'https://github.com/alexandrursu/react-native-whitenoise'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'AVFoundation'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
