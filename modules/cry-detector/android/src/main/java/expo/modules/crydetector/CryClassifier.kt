package expo.modules.crydetector

import android.content.Context
import org.tensorflow.lite.Interpreter
import java.io.Closeable
import java.nio.ByteBuffer
import java.nio.ByteOrder

class CryResult(val crying: Float, val topLabel: String, val topConfidence: Float)

/** Runs Google's YAMNet sound model on the phone. */
class CryClassifier(context: Context) : Closeable {
  private val labels = context.assets.open("yamnet_labels.txt").bufferedReader().readLines()
  private val interpreter = Interpreter(
    context.assets.open("yamnet.tflite").use { it.readBytes() }.let { bytes ->
      ByteBuffer.allocateDirect(bytes.size).order(ByteOrder.nativeOrder()).put(bytes).apply { rewind() }
    },
    Interpreter.Options().setNumThreads(1)
  )
  private val input = ByteBuffer.allocateDirect(WINDOW_SAMPLES * Float.SIZE_BYTES).order(ByteOrder.nativeOrder())
  private val output = Array(1) { FloatArray(labels.size) }

  fun classify(window: ShortArray): CryResult {
    input.rewind()
    for (sample in window) {
      input.putFloat(sample / 32768f)
    }
    input.rewind()
    interpreter.run(input, output)

    val scores = output[0]
    val top = scores.indices.maxBy { scores[it] }
    return CryResult(CRY_LABELS.maxOf { scores[it] }, labels[top], scores[top])
  }

  override fun close() = interpreter.close()

  companion object {
    const val SAMPLE_RATE = 16_000

    /** 0.975 seconds, the length the model expects. */
    const val WINDOW_SAMPLES = 15_600

    /** "Crying, sobbing" and "Baby cry, infant cry". */
    private val CRY_LABELS = intArrayOf(19, 20)
  }
}
