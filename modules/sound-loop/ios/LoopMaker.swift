import AVFoundation

enum LoopError: String, Error {
  case unreadable = "ERR_LOOP_UNREADABLE"
  case tooShort = "ERR_LOOP_TOO_SHORT"
  case silent = "ERR_LOOP_SILENT"

  var message: String {
    switch self {
    case .unreadable: return "The file is not a sound that can be read"
    case .tooShort: return "The sound is too short to loop"
    case .silent: return "The sound is silent"
    }
  }
}

/// Turns any readable sound into a WAV file that repeats without a gap.
enum LoopMaker {
  static let minSeconds = 3.0
  static let maxSeconds = 600.0

  /// Dropped at both ends: clicks, taps on the record button and silence added by encoders.
  private static let edgeSeconds = 0.3
  private static let maxFadeSeconds = 2.0
  private static let chunk: AVAudioFrameCount = 8192

  /// About as loud as the built-in sounds, so switching sounds at night is not a surprise.
  private static let targetRMS = level(-26)
  private static let maxPeak = level(-1)
  private static let maxGain = level(20)

  private static func level(_ decibels: Float) -> Float {
    pow(10, decibels / 20)
  }

  /// Returns false, writing nothing, when the sound is longer than `maxSeconds`.
  static func makeLoop(from input: URL, to output: URL) throws -> Bool {
    let (frames, gain) = try measure(input)
    guard let frames else {
      return false
    }

    let source = try open(input)
    let format = source.processingFormat
    let rate = format.sampleRate
    let edge = Int(edgeSeconds * rate)
    let length = frames - 2 * edge
    let fade = min(Int(maxFadeSeconds * rate), length / 4)

    let result = try AVAudioFile(
      forWriting: output,
      settings: [
        AVFormatIDKey: kAudioFormatLinearPCM,
        AVSampleRateKey: rate,
        AVNumberOfChannelsKey: format.channelCount,
        AVLinearPCMBitDepthKey: 16,
        AVLinearPCMIsFloatKey: false,
        AVLinearPCMIsBigEndianKey: false
      ],
      commonFormat: format.commonFormat,
      interleaved: format.isInterleaved
    )

    // The loop starts after the head and ends with the tail blended into the head,
    // which leads straight back to the start.
    _ = try read(edge, from: source)
    let head = try read(fade, from: source)
    var remaining = length - 2 * fade
    while remaining > 0 {
      let part = try read(min(remaining, Int(chunk)), from: source)
      scale(part, by: gain)
      try result.write(from: part)
      remaining -= Int(part.frameLength)
    }
    let tail = try read(fade, from: source)
    blend(tail, into: head)
    scale(tail, by: gain)
    try result.write(from: tail)
    return true
  }

  /// Decodes the whole file to count its frames, because lengths stored in files can be estimates.
  /// The frame count is nil when the sound is too long.
  private static func measure(_ url: URL) throws -> (frames: Int?, gain: Float) {
    let file = try open(url)
    let format = file.processingFormat
    guard Double(file.length) <= maxSeconds * format.sampleRate else {
      return (nil, 1)
    }
    guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: chunk) else {
      throw LoopError.unreadable
    }

    var frames = 0
    var parts: [(power: Float, peak: Float)] = []
    let expected = Int(file.length)
    // Counted here because asking an unreadable file for its position crashes.
    while frames < expected {
      do {
        try file.read(into: buffer, frameCount: chunk)
      } catch {
        // Some files are slightly shorter than they claim.
        break
      }
      guard buffer.frameLength > 0 else {
        break
      }
      frames += Int(buffer.frameLength)
      var power: Float = 0
      var peak: Float = 0
      forEachChannel(buffer) { samples in
        for sample in samples {
          power += sample * sample
          peak = max(peak, abs(sample))
        }
      }
      parts.append((power / Float(buffer.frameLength * format.channelCount), peak))
    }
    guard frames > 0 else {
      throw LoopError.unreadable
    }
    guard Double(frames) >= minSeconds * format.sampleRate else {
      throw LoopError.tooShort
    }

    // Leave out what will be cut off, so a tap on the button does not affect the volume.
    let skipped = Int(edgeSeconds * format.sampleRate) / Int(chunk) + 1
    let kept = parts.dropFirst(skipped).dropLast(skipped)
    let rms = sqrt(kept.map(\.power).reduce(0, +) / Float(kept.count))
    let peak = kept.map(\.peak).max() ?? 0
    guard rms > level(-90) else {
      throw LoopError.silent
    }
    return (frames, min(targetRMS / rms, maxPeak / peak, maxGain))
  }

  private static func open(_ url: URL) throws -> AVAudioFile {
    guard let file = try? AVAudioFile(forReading: url), (1...2).contains(file.processingFormat.channelCount) else {
      throw LoopError.unreadable
    }
    return file
  }

  private static func read(_ frames: Int, from file: AVAudioFile) throws -> AVAudioPCMBuffer {
    let format = file.processingFormat
    guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(frames)) else {
      throw LoopError.unreadable
    }
    // One read can return fewer frames than asked for, so collect them until there are enough.
    while Int(buffer.frameLength) < frames {
      let missing = AVAudioFrameCount(frames) - buffer.frameLength
      guard let part = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: missing) else {
        throw LoopError.unreadable
      }
      try file.read(into: part, frameCount: missing)
      guard part.frameLength > 0, let from = part.floatChannelData, let to = buffer.floatChannelData else {
        throw LoopError.unreadable
      }
      for channel in 0..<Int(format.channelCount) {
        to[channel].advanced(by: Int(buffer.frameLength)).update(from: from[channel], count: Int(part.frameLength))
      }
      buffer.frameLength += part.frameLength
    }
    return buffer
  }

  /// Equal-power fade: keeps the level steady for noise-like sounds.
  private static func blend(_ tail: AVAudioPCMBuffer, into head: AVAudioPCMBuffer) {
    guard let out = tail.floatChannelData, let into = head.floatChannelData else {
      return
    }
    let frames = Int(tail.frameLength)
    for channel in 0..<Int(tail.format.channelCount) {
      for i in 0..<frames {
        let angle = Float(i) / Float(frames) * .pi / 2
        out[channel][i] = out[channel][i] * cos(angle) + into[channel][i] * sin(angle)
      }
    }
  }

  private static func scale(_ buffer: AVAudioPCMBuffer, by gain: Float) {
    forEachChannel(buffer) { samples in
      for i in samples.indices {
        samples[i] = max(-1, min(1, samples[i] * gain))
      }
    }
  }

  private static func forEachChannel(_ buffer: AVAudioPCMBuffer, _ body: (UnsafeMutableBufferPointer<Float>) -> Void) {
    guard let channels = buffer.floatChannelData else {
      return
    }
    for channel in 0..<Int(buffer.format.channelCount) {
      body(UnsafeMutableBufferPointer(start: channels[channel], count: Int(buffer.frameLength)))
    }
  }
}
