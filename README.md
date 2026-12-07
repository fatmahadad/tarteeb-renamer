# Tarteeb — ترتيب

A desktop tool that renames a pile of files into one ordered series, and shows you the whole plan before it touches anything. Built with Electron.

## What it does

- Pick a folder, and it reads what is in it: name, size, last modified.
- Set the new shape: a name before the number, the separator, the starting number, how many digits, and what to sort by (name, date, or size).
- The whole plan is laid out as a table before anything happens: old name, new name, and a warning on any name that would land on a file that is staying put.
- Extensions are kept by default, can be dropped, or forced to lower case.
- "نفّذي التغيير" only works on a folder you actually opened, never over an existing file, and never outside that folder.
- There is a sample list so the tool can be tried without touching a real folder.

## Built with

Electron and plain JavaScript. The rules live in `lib/tarteeb.js` with no Electron in it, so they run under `node --test`, and the same file loads in the browser for the published preview. The window only gets two powers through a preload bridge: choosing a folder, and applying a plan it was already shown.

```
package.json              electron app, npm start, npm test
main.js                   the window, the folder reading, the rename step
preload.js                the two things the window is allowed to ask for
index.html                the options, the preview table and the warnings
lib/tarteeb.js            the naming rules and the warnings
test/tarteeb.test.js      tests for the rules
```

## Running it

```
npm install
npm start
npm test
```

To save a picture of the window:

```
SHOT=/tmp/tarteeb.png npm start
```
