import AVFoundation
import ExpoModulesCore
import SoundAnalysis

/// Listens to the microphone and reports how likely each short window is to contain crying.
/// Audio is analyzed in memory: it is never written to disk or sent anywhere.
/// The caller must first set an audio session category that allows recording.
public class CryDetectorModule: Module {
  // Everything below is only touched on this queue.
  private let queue = DispatchQueue(label: "expo.modules.crydetector")
  private var engine: AVAudioEngine?
  private var analyzer: SNAudioStreamAnalyzer?
  private var observer: ResultsObserver?
  private var notifications: [NSObjectProtocol] = []
  private var wantsToListen = false

  public func definition() -> ModuleDefinition {
    Name("CryDetector")

    Events("onResult", "onError")

    AsyncFunction("startAsync") {
      guard !self.wantsToListen else {
        return
      }
      try self.startEngine()
      self.wantsToListen = true
      self.observeSystemEvents()
    }.runOnQueue(queue)

    AsyncFunction("stopAsync") {
      self.stop()
    }.runOnQueue(queue)

    OnDestroy {
      self.queue.async {
        self.stop()
      }
    }
  }

  private func startEngine() throws {
    guard AVAudioSession.sharedInstance().recordPermission == .granted else {
      throw MicrophonePermissionException()
    }
    try AVAudioSession.sharedInstance().setActive(true)

    let engine = AVAudioEngine()
    let format = engine.inputNode.outputFormat(forBus: 0)
    guard format.sampleRate > 0, format.channelCount > 0 else {
      throw MicrophoneUnavailableException()
    }

    let request = try SNClassifySoundRequest(classifierIdentifier: .version1)
    request.windowDuration = CMTime(seconds: 1.5, preferredTimescale: 48_000)
    request.overlapFactor = 0.5

    let observer = ResultsObserver(
      onResult: { [weak self] result in
        self?.sendEvent("onResult", result)
      },
      onError: { [weak self] error in
        self?.sendEvent("onError", ["message": error.localizedDescription])
      }
    )
    let analyzer = SNAudioStreamAnalyzer(format: format)
    try analyzer.add(request, withObserver: observer)

    engine.inputNode.installTap(onBus: 0, bufferSize: 8192, format: format) { [queue] buffer, time in
      queue.async {
        analyzer.analyze(buffer, atAudioFramePosition: time.sampleTime)
      }
    }
    do {
      engine.prepare()
      try engine.start()
    } catch {
      engine.inputNode.removeTap(onBus: 0)
      throw error
    }

    self.engine = engine
    self.analyzer = analyzer
    self.observer = observer
  }

  private func stopEngine() {
    engine?.inputNode.removeTap(onBus: 0)
    engine?.stop()
    analyzer?.removeAllRequests()
    engine = nil
    analyzer = nil
    observer = nil
  }

  private func stop() {
    wantsToListen = false
    notifications.forEach(NotificationCenter.default.removeObserver)
    notifications = []
    stopEngine()
  }

  /// Phone calls, headphones and other audio changes stop the engine, so start it again.
  private func observeSystemEvents() {
    let center = NotificationCenter.default
    notifications = [
      center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: nil) { [weak self] notification in
        let changed = notification.object as? AVAudioEngine
        self?.queue.async {
          guard let self, changed === self.engine else {
            return
          }
          self.restart()
        }
      },
      center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: nil) { [weak self] notification in
        let type = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        guard type == AVAudioSession.InterruptionType.ended.rawValue else {
          return
        }
        self?.queue.async {
          self?.restart()
        }
      }
    ]
  }

  private func restart() {
    guard wantsToListen else {
      return
    }
    stopEngine()
    do {
      try startEngine()
    } catch {
      stop()
      sendEvent("onError", ["message": error.localizedDescription])
    }
  }
}

private final class ResultsObserver: NSObject, SNResultsObserving {
  private let onResult: ([String: Any]) -> Void
  private let onError: (Error) -> Void

  init(onResult: @escaping ([String: Any]) -> Void, onError: @escaping (Error) -> Void) {
    self.onResult = onResult
    self.onError = onError
  }

  func request(_ request: SNRequest, didProduce result: SNResult) {
    guard let result = result as? SNClassificationResult, let top = result.classifications.first else {
      return
    }
    onResult([
      "crying": result.classification(forIdentifier: "baby_crying")?.confidence ?? 0,
      "topLabel": top.identifier,
      "topConfidence": top.confidence
    ])
  }

  func request(_ request: SNRequest, didFailWithError error: Error) {
    onError(error)
  }
}

private final class MicrophonePermissionException: Exception {
  override var reason: String {
    "Microphone access has not been granted"
  }
}

private final class MicrophoneUnavailableException: Exception {
  override var reason: String {
    "The microphone is not available right now"
  }
}
