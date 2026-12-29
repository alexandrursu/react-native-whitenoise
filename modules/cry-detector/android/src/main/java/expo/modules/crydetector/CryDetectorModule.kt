package expo.modules.crydetector

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CryDetectorModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val lock = Any()
  private var listener: MicrophoneListener? = null

  override fun definition() = ModuleDefinition {
    Name("CryDetector")

    Events("onResult", "onError")

    AsyncFunction("startAsync") {
      synchronized(lock) {
        // Always starts fresh, because the service ends when the app is swiped away.
        stop()
        start()
      }
    }

    AsyncFunction("stopAsync") {
      synchronized(lock) { stop() }
    }

    OnDestroy {
      synchronized(lock) { stop() }
    }
  }

  private fun start() {
    val permission = ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
    if (permission != PackageManager.PERMISSION_GRANTED) {
      throw MicrophonePermissionException()
    }
    ListeningService.start(context)
    val classifier = CryClassifier(context)
    try {
      listener = MicrophoneListener(classifier, ::sendResult, ::sendError)
    } catch (error: Exception) {
      classifier.close()
      ListeningService.stop(context)
      throw error
    }
  }

  private fun stop() {
    listener?.stop()
    listener = null
    appContext.reactContext?.let { ListeningService.stop(it) }
  }

  private fun sendResult(result: CryResult) = sendEvent(
    "onResult",
    mapOf(
      "crying" to result.crying,
      "topLabel" to result.topLabel,
      "topConfidence" to result.topConfidence
    )
  )

  private fun sendError(error: Exception) {
    appContext.reactContext?.let { ListeningService.stop(it) }
    sendEvent("onError", mapOf("message" to (error.message ?: "Cry detection stopped")))
  }
}

class MicrophonePermissionException : CodedException("Microphone access has not been granted")

class MicrophoneUnavailableException : CodedException("The microphone is not available right now")
