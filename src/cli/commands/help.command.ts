import chalk from 'chalk';
import {Command} from './command.interface.js';

export const HELP_COMMAND: Command = {
  name: '--help',
  async execute(): Promise<void> {
    console.log(chalk.blue(`Программа для подготовки данных для REST API сервера.

Пример: npm run cli -- --<command> [arguments]

Команды:
  --version                    выводит номер версии
  --help                       печатает этот текст
  --import <path>              сохраняет предложения из TSV в MongoDB
  --generate <n> <path> <url>   создаёт TSV с тестовыми данными`));
  },
};
