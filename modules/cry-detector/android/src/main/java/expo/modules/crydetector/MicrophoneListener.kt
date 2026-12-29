package expo.modules.crydetector

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder

/**
 * Classifies the last second of microphone audio about twice a second, on its own thread.
 * Audio is only kept in memory: it is never written to disk or sent anywhere.
 */
class MicrophoneListener(
  private val classifier: CryClassifier,
  private val onResult: (CryResult) -> Unit,
  private val onError: (Exception) -> Unit
) {
  @Volatile
  private var listening = true
  private val recorder = createRecorder()
  private val thread = Thread(::listen, "cry-detector")

  init {
    recorder.startRecording()
    if (recorder.recordingState != AudioRecord.RECORDSTATE_RECORDING) {
      recorder.release()
      throw MicrophoneUnavailableException()
    }
    thread.start()
  }

  fun stop() {
    listening = false
    // The thread notices after its current read, which takes half a second at most.
    thread.join()
  }

  private fun listen() {
    val window = ShortArray(CryClassifier.WINDOW_SAMPLES)
    val step = window.size / 2
    try {
      while (listening) {
        window.copyInto(window, 0, step)
        var filled = window.size - step
        while (listening && filled < window.size) {
          val count = recorder.read(window, filled, window.size - filled)
          if (count <= 0) throw MicrophoneUnavailableException()
          filled += count
        }
        if (listening) onResult(classifier.classify(window))
      }
    } catch (error: Exception) {
      if (listening) onError(error)
    } finally {
      recorder.release()
      classifier.close()
    }
  }

  // The module checks the permission before it creates a listener.
  @SuppressLint("MissingPermission")
  private fun createRecorder(): AudioRecord {
    val channel = AudioFormat.CHANNEL_IN_MONO
    val encoding = AudioFormat.ENCODING_PCM_16BIT
    val twoSeconds = CryClassifier.SAMPLE_RATE * 2 * Short.SIZE_BYTES
    val minimum = AudioRecord.getMinBufferSize(CryClassifier.SAMPLE_RATE, channel, encoding)
    val recorder = AudioRecord(
      // Leaves the sound as it is: no noise filter that could remove quiet crying.
      MediaRecorder.AudioSource.VOICE_RECOGNITION,
      CryClassifier.SAMPLE_RATE,
      channel,
      encoding,
      maxOf(minimum, twoSeconds)
    )
    if (recorder.state != AudioRecord.STATE_INITIALIZED) {
      recorder.release()
      throw MicrophoneUnavailableException()
    }
    return recorder
  }
}
