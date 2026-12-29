export const MAX_NAME_LENGTH = 40;

/** Turns a file name such as "summer_rain-2.mp3" into a name to show: "summer rain 2". */
export function soundNameFromFile(fileName: string) {
  const name = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-\s]+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return name || 'My sound';
}
