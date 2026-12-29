package expo.modules.soundloop

import android.net.Uri
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class SoundLoopModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SoundLoop")

    AsyncFunction("makeLoopAsync") { input: Uri, output: Uri ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val outputPath = output.path ?: throw Exceptions.IllegalArgument("The output must be a file")
      try {
        LoopMaker.makeLoop(context, input, File(outputPath))
      } catch (error: LoopException) {
        throw CodedException(error.code, error.message, error)
      }
    }
  }
}
