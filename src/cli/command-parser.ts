export type ParsedCommand = {name: string; parameters: string[]};

export class CommandParser {
  public static parse(argumentsList: string[]): ParsedCommand {
    const [name = '--help', ...parameters] = argumentsList;
    return {name, parameters};
  }
}
