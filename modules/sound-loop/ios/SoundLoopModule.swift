import ExpoModulesCore

public class SoundLoopModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SoundLoop")

    AsyncFunction("makeLoopAsync") { (input: URL, output: URL) -> Bool in
      do {
        return try LoopMaker.makeLoop(from: input, to: output)
      } catch let error as LoopError {
        throw Exception(name: "LoopError", description: error.message, code: error.rawValue)
      }
    }
  }
}
