#!/usr/bin/env node
import 'reflect-metadata';
import process from 'node:process';
import chalk from 'chalk';
import {CLIApplication, GenerateCommand, HELP_COMMAND, ImportCommand, VERSION_COMMAND} from './cli/index.js';
import {getErrorMessage} from './shared/helpers/index.js';

try {
  const application = new CLIApplication();
  application.registerCommands([HELP_COMMAND, VERSION_COMMAND, new ImportCommand(), new GenerateCommand()]);
  await application.processCommand(process.argv.slice(2));
} catch (error) {
  console.error(chalk.red(getErrorMessage(error)));
  process.exitCode = 1;
}
