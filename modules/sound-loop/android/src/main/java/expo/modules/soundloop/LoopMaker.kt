package expo.modules.soundloop

import android.content.Context
import android.net.Uri
import java.io.DataInputStream
import java.io.File
import java.io.OutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

class LoopException private constructor(val code: String, message: String, cause: Throwable? = null) :
  Exception(message, cause) {
  companion object {
    fun unreadable(cause: Throwable? = null) =
      LoopException("ERR_LOOP_UNREADABLE", "The file is not a sound that can be read", cause)

    fun tooShort() = LoopException("ERR_LOOP_TOO_SHORT", "The sound is too short to loop")

    fun silent() = LoopException("ERR_LOOP_SILENT", "The sound is silent")
  }
}

/**
 * Turns any readable sound into a WAV file that repeats without a gap.
 * Keep the numbers and steps the same as in ios/LoopMaker.swift.
 */
object LoopMaker {
  private const val MIN_SECONDS = 3.0
  private const val MAX_SECONDS = 600.0

  /** Dropped at both ends: clicks, taps on the record button and silence added by encoders. */
  private const val EDGE_SECONDS = 0.3
  private const val MAX_FADE_SECONDS = 2.0
  private const val CHUNK = 8192

  /** About as loud as the built-in sounds, so switching sounds at night is not a surprise. */
  private val targetRms = level(-26)
  private val maxPeak = level(-1)
  private val maxGain = level(20)

  private fun level(decibels: Int) = 10f.pow(decibels / 20f)

  /** Returns false, writing nothing, when the sound is longer than 10 minutes. */
  fun makeLoop(context: Context, input: Uri, output: File): Boolean {
    val decoded = File.createTempFile("decoded", ".pcm", context.cacheDir)
    try {
      val sound = SoundDecoder.decode(context, input, decoded, MAX_SECONDS) ?: return false
      if (sound.frames < MIN_SECONDS * sound.sampleRate) throw LoopException.tooShort()
      val gain = measureGain(sound)
      output.outputStream().buffered(1 shl 16).use { writeLoop(sound, gain, it) }
      return true
    } finally {
      decoded.delete()
    }
  }

  private fun measureGain(sound: DecodedSound): Float {
    val powers = mutableListOf<Double>()
    val peaks = mutableListOf<Float>()
    open(sound).use { stream ->
      var remaining = sound.frames
      while (remaining > 0) {
        val part = read(stream, min(remaining, CHUNK), sound.channels)
        powers.add(part.sumOf { it.toDouble() * it } / part.size)
        peaks.add(part.maxOf { abs(it) })
        remaining -= part.size / sound.channels
      }
    }

    // Leave out what will be cut off, so a tap on the button does not affect the volume.
    val skipped = (EDGE_SECONDS * sound.sampleRate).toInt() / CHUNK + 1
    val rms = sqrt(powers.drop(skipped).dropLast(skipped).average()).toFloat()
    val peak = peaks.drop(skipped).dropLast(skipped).max()
    if (rms <= level(-90)) throw LoopException.silent()
    return minOf(targetRms / rms, maxPeak / peak, maxGain)
  }

  /**
   * The loop starts after the head and ends with the tail blended into the head,
   * which leads straight back to the start.
   */
  private fun writeLoop(sound: DecodedSound, gain: Float, output: OutputStream) {
    val edge = (EDGE_SECONDS * sound.sampleRate).toInt()
    val length = sound.frames - 2 * edge
    val fade = min((MAX_FADE_SECONDS * sound.sampleRate).toInt(), length / 4)

    output.write(wavHeader(sound, frames = length - fade))
    open(sound).use { stream ->
      read(stream, edge, sound.channels)
      val head = read(stream, fade, sound.channels)
      var remaining = length - 2 * fade
      while (remaining > 0) {
        val part = read(stream, min(remaining, CHUNK), sound.channels)
        write(output, part, gain)
        remaining -= part.size / sound.channels
      }
      val tail = read(stream, fade, sound.channels)
      blend(tail, head, sound.channels)
      write(output, tail, gain)
    }
  }

  /** Equal-power fade: keeps the level steady for noise-like sounds. */
  private fun blend(tail: FloatArray, head: FloatArray, channels: Int) {
    val frames = tail.size / channels
    for (i in tail.indices) {
      val angle = (i / channels).toFloat() / frames * PI.toFloat() / 2
      tail[i] = tail[i] * cos(angle) + head[i] * sin(angle)
    }
  }

  private fun open(sound: DecodedSound) = DataInputStream(sound.file.inputStream().buffered(1 shl 16))

  private fun read(stream: DataInputStream, frames: Int, channels: Int): FloatArray {
    val bytes = ByteArray(frames * channels * Short.SIZE_BYTES)
    stream.readFully(bytes)
    val samples = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
    return FloatArray(frames * channels) { samples.get(it) / 32768f }
  }

  private fun write(output: OutputStream, samples: FloatArray, gain: Float) {
    val bytes = ByteBuffer.allocate(samples.size * Short.SIZE_BYTES).order(ByteOrder.LITTLE_ENDIAN)
    for (sample in samples) {
      bytes.putShort((sample * gain * 32768).roundToInt().coerceIn(-32768, 32767).toShort())
    }
    output.write(bytes.array())
  }

  private fun wavHeader(sound: DecodedSound, frames: Int): ByteArray {
    val frameBytes = sound.channels * Short.SIZE_BYTES
    val dataBytes = frames * frameBytes
    return ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
      .put("RIFF".toByteArray()).putInt(36 + dataBytes).put("WAVE".toByteArray())
      .put("fmt ".toByteArray()).putInt(16)
      .putShort(1) // PCM
      .putShort(sound.channels.toShort())
      .putInt(sound.sampleRate)
      .putInt(sound.sampleRate * frameBytes)
      .putShort(frameBytes.toShort())
      .putShort(16) // bits per sample
      .put("data".toByteArray()).putInt(dataBytes)
      .array()
  }
}
