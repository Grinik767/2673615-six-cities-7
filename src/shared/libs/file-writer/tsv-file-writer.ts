import {createWriteStream, WriteStream} from 'node:fs';
import {once} from 'node:events';
import {finished} from 'node:stream/promises';
import {FileWriter} from './file-writer.interface.js';

const BUFFER_SIZE_BYTES = 64 * 1024;

export class TSVFileWriter implements FileWriter {
  private readonly stream: WriteStream;
  private readonly completion: Promise<void>;
  private error?: Error;

  constructor(filename: string) {
    this.stream = createWriteStream(filename, {flags: 'w', encoding: 'utf8', highWaterMark: BUFFER_SIZE_BYTES});
    this.completion = this.waitForCompletion();
  }

  public async write(line: string): Promise<void> {
    if (this.error) {
      throw this.error;
    }
    if (!this.stream.write(`${line}\n`)) {
      await once(this.stream, 'drain');
    }
  }

  public async close(): Promise<void> {
    this.stream.end();
    await this.completion;
    if (this.error) {
      throw this.error;
    }
  }

  public destroy(): void {
    this.stream.destroy();
  }

  private async waitForCompletion(): Promise<void> {
    try {
      await finished(this.stream);
    } catch (error) {
      this.error = error instanceof Error ? error : new Error(String(error));
    }
  }
}
