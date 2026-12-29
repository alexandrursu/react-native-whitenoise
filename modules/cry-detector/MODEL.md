# Sound model used on Android

`android/src/main/assets/yamnet.tflite` is Google's YAMNet, unchanged.

- Source: https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite (downloaded 2026-12-28)
- SHA-256: `4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf`
- License: [Apache 2.0](https://github.com/tensorflow/models/blob/master/LICENSE), from the [project's repository](https://github.com/tensorflow/models/tree/master/research/audioset/yamnet)
- `yamnet_labels.txt` is the label list stored inside the model file.

iPhones use the sound classifier built into iOS instead.
