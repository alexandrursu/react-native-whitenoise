package expo.modules.soundloop

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.Build
import java.io.File
import java.io.OutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.roundToInt

/** Raw 16-bit little-endian samples, with the channels interleaved. */
class DecodedSound(val file: File, val sampleRate: Int, val channels: Int, val frames: Int)

/** Decodes any sound the phone can read. */
object SoundDecoder {
  private const val TIMEOUT_US = 10_000L

  /** Returns null when the sound is longer than `maxSeconds`. */
  fun decode(context: Context, input: Uri, output: File, maxSeconds: Double): DecodedSound? {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      extractor.setDataSource(context, input, null)
      val track = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
      } ?: throw LoopException.unreadable()
      extractor.selectTrack(track)

      val format = extractor.getTrackFormat(track)
      if (format.containsKey(MediaFormat.KEY_DURATION) &&
        format.getLong(MediaFormat.KEY_DURATION) > maxSeconds * 1_000_000
      ) {
        return null
      }
      codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
      codec.configure(format, null, null, 0)
      codec.start()
      return output.outputStream().buffered(1 shl 16).use { run(extractor, codec, it, output, maxSeconds) }
    } catch (error: LoopException) {
      throw error
    } catch (error: Exception) {
      // The media classes throw many kinds of exceptions for files they cannot read.
      throw LoopException.unreadable(error)
    } finally {
      codec?.release()
      extractor.release()
    }
  }

  private fun run(
    extractor: MediaExtractor,
    codec: MediaCodec,
    stream: OutputStream,
    file: File,
    maxSeconds: Double
  ): DecodedSound? {
    val info = MediaCodec.BufferInfo()
    var format = codec.outputFormat
    var samples = 0L
    var inputDone = false

    while (true) {
      if (!inputDone) {
        val index = codec.dequeueInputBuffer(TIMEOUT_US)
        if (index >= 0) {
          val size = extractor.readSampleData(codec.getInputBuffer(index)!!, 0)
          if (size < 0) {
            codec.queueInputBuffer(index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
            inputDone = true
          } else {
            codec.queueInputBuffer(index, 0, size, extractor.sampleTime, 0)
            extractor.advance()
          }
        }
      }

      val index = codec.dequeueOutputBuffer(info, TIMEOUT_US)
      if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        // Changes before the first sound are normal. Later ones cannot be put in one file.
        if (samples > 0 && !sameLayout(format, codec.outputFormat)) throw LoopException.unreadable()
        format = codec.outputFormat
      } else if (index >= 0) {
        val buffer = codec.getOutputBuffer(index)!!
        buffer.position(info.offset).limit(info.offset + info.size)
        val bytes = to16Bit(buffer.slice().order(ByteOrder.nativeOrder()), encoding(format))
        stream.write(bytes)
        samples += bytes.size / Short.SIZE_BYTES
        codec.releaseOutputBuffer(index, false)

        if (samples / channels(format) > maxSeconds * sampleRate(format)) return null
        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
      }
    }

    if (channels(format) !in 1..2 || samples == 0L) throw LoopException.unreadable()
    return DecodedSound(file, sampleRate(format), channels(format), (samples / channels(format)).toInt())
  }

  private fun sampleRate(format: MediaFormat) = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)

  private fun channels(format: MediaFormat) = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)

  private fun encoding(format: MediaFormat) =
    if (format.containsKey(MediaFormat.KEY_PCM_ENCODING)) {
      format.getInteger(MediaFormat.KEY_PCM_ENCODING)
    } else {
      AudioFormat.ENCODING_PCM_16BIT
    }

  private fun sameLayout(a: MediaFormat, b: MediaFormat) =
    sampleRate(a) == sampleRate(b) && channels(a) == channels(b) && encoding(a) == encoding(b)

  private fun to16Bit(input: ByteBuffer, encoding: Int): ByteArray {
    if (encoding == AudioFormat.ENCODING_PCM_16BIT) {
      return ByteArray(input.remaining()).also { input.get(it) }
    }
    val output = ByteBuffer.allocate(input.remaining()).order(ByteOrder.LITTLE_ENDIAN)
    when {
      encoding == AudioFormat.ENCODING_PCM_FLOAT ->
        while (input.remaining() >= 4) {
          output.putShort((input.getFloat() * 32767).roundToInt().coerceIn(-32768, 32767).toShort())
        }
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && encoding == AudioFormat.ENCODING_PCM_24BIT_PACKED ->
        while (input.remaining() >= 3) {
          // Little-endian, so the first byte is the least important one.
          input.get()
          output.put(input.get()).put(input.get())
        }
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && encoding == AudioFormat.ENCODING_PCM_32BIT ->
        while (input.remaining() >= 4) {
          output.putShort((input.getInt() shr 16).toShort())
        }
      else -> throw LoopException.unreadable()
    }
    return output.array().copyOf(output.position())
  }
}
