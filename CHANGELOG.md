# Changelog

All notable user-facing changes to Turnleaf are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added

- The Review tab can search its comments and suggestions: the new **Search** icon next to **Sort** opens a box, and the list shows only what holds every word typed, in any message, an author's name, the commented text (its first 80 characters), a suggestion's text or the file path, ignoring case and accents. Matches are marked, the chips count only them, and **Accept all** and **Reject all** are hidden while searching. The editor shows the same comments as before. The search works in **Open Larger View** too and is kept until the window closes or another project is linked. See [The Review tab](docs/guide/comments.md#the-review-tab).

## 0.10.11

### Added

- The Review tab can order its list by time: the new **Sort** icon next to **Highlights** offers **Place in the text** (by file, then line, as before), **Created** and **Last reply**, newest first. In an order by time each card names its file next to the line. See [The Review tab](docs/guide/comments.md#the-review-tab).
- The new **Author** icon next to it shows one author's comments and suggestions, in the list and in the editor, with the number of each for every author. Its icon shows the chosen author's initials, and **Accept all** and **Reject all** then decide only that author's suggestions.

### Changed

- **Turnleaf: Filter Threads by Author** now matches the author who started a comment, not everyone who replied in it; it also filters suggestions, and the choice is kept for the workspace.

## 0.10.10

### Added

- Comment markers **in the text**, the new default while word wrap is on (`turnleaf.commentMarkers`: `inline`, **In the text** under **Review appearance**): a 💬 icon right after each comment's highlighted text, which word wrap counts, and no gutter marker. Two comments on one line get two icons. Cmd-click an icon (Ctrl-click on Windows and Linux), or choose **Open thread** in its hover, to open the thread under it; Cmd-click it again or close the thread to remove the marker. A closed comment with an icon has no editor thread, so it is not in the editor's own **Comments** view, and closing a thread drops a reply typed but not submitted. Icons follow the Review chips and the **Highlights** switch; where inlay hints are switched off, a mark after the highlighted text stands for the comment. See [Where markers go with word wrap on](docs/guide/comments.md#where-markers-go-with-word-wrap-on).

### Changed

- With word wrap on, comment markers go in the text by default instead of below the paragraph. Choose **Below the paragraph** or **On the commented line** under **Review appearance** to keep gutter markers.

### Fixed

- With markers below the paragraph, a comment without a blank line under it that was opened from its hover or the sidebar kept its marker until another comment was opened; closing its thread now removes the marker.

## 0.10.9

### Added

- Template support files can be synchronized and commented on alongside `.tex`, `.bib`, `.sty` and `.cls`: BibTeX styles (`.bst`), biblatex styles (`.bbx`, `.cbx`, `.lbx`), and `.def`, `.cfg`, `.clo` and `.ltx` files. **Choose files** and the command line's `--all-sources` list them. Like other text files they must be UTF-8 with LF line endings; an older style file saved in Latin-1 or with CRLF line endings is refused with the line to fix.

## 0.10.8

### Added

- A command line, `turnleaf` (`npm run build:cli`, then `node dist/cli.js`), for scripts and AI agents: `sign-in`, `projects`, `link`, `pull`, `status` and `send`. `send` writes only with `--yes`, refuses file edits unless Track Changes is on for the account and a created file with content (`--allow-untracked-edits` lifts both), refuses suggestion decisions and file changes with `--comments-only`, and needs `--allow-deletes` for any deletion. A cookie from `TURNLEAF_COOKIE` or a chosen session file goes only to the server the caller named, never to another one written in a folder's link file, and a session file inside a linked folder is refused; unknown options and empty values are usage errors; every failure is printed as JSON with `--json`, with exit codes by kind. It is not part of the extension package. See [Command line for scripts and agents](docs/guide/command-line.md).

### Fixed

- A local sync state whose queued changes include a kind Turnleaf never queues (for example a file deletion written into `state.json` by hand) is refused with a message instead of being sent.

## 0.10.7

### Changed

- Git now ignores everything in `.turnleaf/`, including `.turnleaf/projects/<project-key>/` with its sync state, history, review files and press record. Turnleaf keeps a `.gitignore` file containing `*` inside `.turnleaf/`, so `git status` no longer lists the folder and `git add -A` does not commit it. Turnleaf still does not run Git or change your own `.gitignore` or `.git` folder. It writes the file again when it is missing and leaves an edited copy as it is.

## 0.10.6

### Added

- A record of button presses and commands, to find out why a press did nothing: `.turnleaf/projects/<project-key>/actions.jsonl` gets a line when a button in the sidebar or the panel is pressed, when its command starts and when it ends, with the outcome (such as `sent`, `busy`, `summary-refreshing` or `too-soon-after-summary-change`). It never holds your session cookie, file contents or comment text. The file stays under 1 MB, with one older copy (`actions.1.jsonl`). A record that cannot be written never stops a command.
- The **Turnleaf** output channel now shows the time on every line and says in one line what each press or command came to, for example `Send press (panel, 0.10.6) — not sent: summary refreshing (live event otUpdateApplied 22:37:36)`. It also lists each live event and each refresh of the Send summary with what started it.

### Changed

- While the Send summary refreshes, and for 0.65 s after it changes, **Send** and **Send undo** read **Refreshing…** and cannot be pressed. A muted line **Updating: …** says what changed, for example `main.tex saved`. Send only sends the summary you saw: a press is never kept to send after the refresh, and a press on a button drawn with an older summary does not send.
- A press on **Send** or **Send undo** that did not send now says so in the summary, for example **Not sent: the summary was refreshing. Press Send again when it shows Send.** The notice stays with the summary it was pressed on until the next press or the next change of that summary; **Cancel** on an undo summary removes it. The extra clicks of a double or triple click get no notice.
- A press on **Send** while another operation runs now names that operation in the summary (**Not sent: Get latest is still running. Press Send again when it has finished.**) instead of showing a pop-up.

### Fixed

- A click on a sidebar or panel button was lost when the view redrew between pressing and releasing the mouse button. The view now waits to redraw while a button is held down, for up to 1 s.

## 0.10.5

### Added

- Choose how suggested deletions are shown in the editor: **Struck through** (as before), **Marker** or **Inlay hint**, under **Suggested deletions** in **Project setup → Review appearance**, with **Turnleaf: Change How Suggested Deletions Are Shown**, or with the `turnleaf.deletionDisplay` setting. Word wrap does not count struck-through deleted text, so wrapped rows with long deletions ran past the editor's edge; **Marker** adds no text, and **Inlay hint** shows the deleted text where word wrap counts it.

### Changed

- **Project setup → Comment appearance** is now **Review appearance**.

## 0.10.4

### Changed

- Editor highlights and gutter comment markers now follow the **Review** tab filter chips (**Open**, **Resolved**, **Suggestions** and **Going out**). Resolved comments stay out of the editor while **Resolved** is off, and turning **Suggestions** off hides suggested insertions and struck-through deletions.
- The **Highlights** switch (**Turnleaf: Toggle Review Highlights**) now hides or shows inline highlights for all selected review items (both commented text and suggestions) while keeping gutter markers for the active comment categories. Explicitly opening a filtered-out thread (such as from **Show in editor**) still reveals it in the editor.

## 0.10.3

### Added

- Accept or reject the suggestions in the editor selection: **Turnleaf: Accept Suggestions in Selection on Send** and **Turnleaf: Reject Suggestions in Selection on Send**, in the editor's context menu and the Command Palette. As in Overleaf's review panel, they decide the suggested insertions that overlap the selection and the suggested deletions inside it.
- Accept or reject one author's suggestions in a file: **By author…** next to **Accept all** in the sidebar when a file has suggestions from two or more authors, and **Turnleaf: Accept Suggestions by Author in File on Send** / **Reject…** in the Command Palette.
- **Accept All Suggestions in File on Send** and **Reject All Suggestions in File on Send** are now in the Command Palette, for the file you are editing.

### Fixed

- **Sign in with browser** no longer waits in vain when a sign-in window from an earlier attempt is still running, for example after the editor restarted. Turnleaf says so and offers to close that window. It also closes its sign-in window when the editor stops.
- **Sign in with browser** no longer waits for 10 minutes when the browser ignores Turnleaf's connection, as a managed Chrome does when an administrator turned remote debugging off. Turnleaf names the policy, closes the window and offers **Paste session cookie**. The Turnleaf output channel now shows the sign-in's progress (connected, Overleaf page reached, session not accepted yet), never the cookie, and a session Overleaf did not accept at first is checked again every 15 seconds.

## 0.10.2

### Added

- A long first message on a sidebar comment card, cut to three lines, now has **Show more** and **Show less** under it. Unfolding a card's replies also shows its first message in full. Each card keeps the choice when the list refreshes.

## 0.10.1

### Added

- Each comment card in the sidebar shows the thread's newest reply under the first message: author, time and the first two lines of its text. Clicking the reply count unfolds every reply in full inside the card, and the card remembers whether it is unfolded. A reply not yet sent is marked **Pending send**.

## 0.10.0

### Changed

- The extension is now **Turnleaf**, with the extension ID `zeyuxu.turnleaf`. Commands use the `Turnleaf:` category, the Activity Bar container and the output channel are named "Turnleaf", settings use the `turnleaf.` prefix, and local state lives in `.turnleaf/`.
- Settings, local state and sign-ins of earlier versions are not carried over: install Turnleaf, sign in, link the project and choose the files again. Send or discard pending drafts before switching.

### Added

- A **Getting Started** walkthrough (**Welcome → Walkthroughs**, or **Turnleaf: Open Getting Started**): sign in, link a project, choose files, get latest, review comments, enable sending and send.

### Fixed

- The Turnleaf overview opens on its own only in a workspace that holds `.tex` files, not in every new folder.
- The added and removed line counts next to each file match the lines its diff marks: a changed line counts once as removed and once as added, however many edits it has, and a new line counts once.

## 0.9.4

- Nothing is synchronized until files are chosen; `main.tex` and `references.bib` are no longer assumed.
- Choosing a project opens **Choose files** with the project's Overleaf source files ticked, the main document first.
- A selected file that is missing both locally and on Overleaf starts unticked, so **OK** removes it from the selection.

## 0.9.3

- Released under the MIT License.

## 0.9.2

- The comment change that blocks Send is listed first under **Waiting** and marked **Blocks Send**.
- Long comment texts in the outgoing summary fold to four lines.
- The file and line of each outgoing row link to that place in the editor.
- With word wrap on, a comment marker stays below its paragraph whether highlights are on or off.

## 0.9.1

- AI agents and scripts can start new comment threads by saving JSON files in `review/new/`.
- Local review files for agents and scripts are on by default.
- **Open**, **Resolved**, **Suggestions** and **Going out** filters in the Review tab.
- New comments follow their text through later edits.
- **Show in editor** on outgoing comment rows.
- With word wrap on, comment markers go below the paragraph instead of on every wrapped row.

## 0.9.0

- Pictures and PDF figures (PNG, JPG, PDF) are synchronized by content in Get latest, Send and Undo this send.
- An optional fast Send check, with a **Full**/**Fast** switch in the outgoing summary.
- "Checking Overleaf…" shows while the first read after opening the window, or after changing the file selection, runs.

## 0.8.0

- The separate send preview is replaced by an always-visible outgoing summary with one **Send**.
- **Undo this send** takes a send back from Overleaf.
- Local text files that are not on Overleaf yet can be selected and are created at Send.
- The sync state comes first in the sidebar header.

## 0.7.4

- No longer asks for **Use this baseline** by mistake after upgrading from an earlier version.

## 0.7.3

- **Review**, **Setup** and **Sync** tabs in the sidebar.
- Comments whose text was deleted on Overleaf are explained and kept, with the text they were on.

## 0.7.2

- Reviewer names and initials on suggestions, and local date and time on comments and suggestions.
- Clear outline comment markers are turned on for linked workspaces. The previous appearance can be restored in **Project setup → Comment appearance**, and that choice is remembered.

## 0.7.1

- Comments are available as files for AI agents and scripts: an index, a Markdown overview and one JSON file per thread, where replies and resolutions can be queued.
- A finished incoming preview closes after **Apply**.

## 0.7.0

- Fixed comment threads disappearing from the editor after a live update.
- Editor hovers show the date and **Open thread**, **Reply** and **Resolve** links.
- A **Highlights** switch hides or shows every comment highlight.
- Edit or delete your own messages from the review cards and the larger view.
- **Accept all** and **Reject all** suggestions in a file.

## 0.6.0

- Accept and reject suggestions from the sidebar and from the editor hover. Decisions are sent with Send, and rejections also update your local files.

## 0.5.0

- Overleaf-style review cards with author, date, line and a resolve button.
- **Current file** / **All files** switch; the larger view shows the selected thread beside the list.
- Distinct gutter markers for open, resolved and new comments.
- Suggested deletions are shown struck through.
- The extension version is shown in the sidebar.

## 0.4.1

- Edits that were typed and deleted again on Overleaf no longer show as incoming changes.
- Sign out closes the live connection.

## 0.4.0

- **Sign in with Browser**: sign in on Overleaf's own page in a separate browser window. Pasting a session cookie remains available.
- Live updates: one connection per project shows Overleaf edits and comments as they happen.
- Send transmits your reviewed edits as versioned edits instead of whole-file uploads.
- Overleaf changes that do not overlap yours are applied first with **Apply & send**.
- First syncs offer **Use Overleaf version**, **Keep my version** or **Merge manually** for files that differ.

## 0.3.2

- Simpler sidebar with each control in one place, and smoother redrawing.

## 0.3.1

- **Update selection** re-attaches a new comment after its text changed, keeping its message and replies.
- Gutter markers open and close threads with a click.

## 0.3.0

- Synchronization no longer uses Git: state, history and recovery copies are kept in a local folder.
- All comment actions are queued and sent together with file changes.
- New comments from an editor selection.
- **Sync history** with exact file diffs.

## 0.2.1

- Outline icons in a more compact sidebar, and green/red colors in diffs.
- Optional outline comment markers under **Project setup → Comment appearance**.

## 0.2.0

- Sidebar home with guided setup.
- Review of saved files before sending, and merge previews for incoming changes, using the editor's diff view.
- Editable comment threads in the editor.
- Configurable remote checks.

## 0.1.1

- Pull Overleaf changes and push reviewed changes, with writes off by default and a confirmation for each write.
- Replies and resolve/reopen, local **Addressed**/**Declined** status, review log export and annotated review PDF.

## 0.1.0

- First version: sign in, link a project, and inspect its files, comments and suggestions read-only.
