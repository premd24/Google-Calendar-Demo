# Writing and maintaining the docs (for developers and AI agents)

This repo is the source of truth for the product documentation. When a change is merged, GitHub Actions sends the
folder to the docs platform. The owner then reviews the changes there as drafts and publishes them.
Pull requests only get a check; nothing is written until the merge.

Read this file before you create, edit, move or delete any page. AI agents: follow it literally, and use the
checklist at the end before you finish.

## 1. Folder rules

- Each file is one page and starts with a small header: `id`, `title`, `order`.
- The `id` is the page's permanent identity. Rename or move the file, keep the `id`, and the page's history stays attached.
- Every folder needs an `index.md`. The folder's name becomes the section.
- Links to other pages are relative (`./batch-expiry.md#steps`). Images are files in the repo.
- Only supported Markdown works. Raw HTML and footnotes fail the check, so nothing is silently dropped.

The rest of this file explains each rule and how to apply it.

## 2. Layout

This is the skeleton in `guide/` of this template. The reader shows it as the numbered contents on the left.

```
guide/                              <- the linked folder (the admin says which folder is synced)
  index.md                          <- the product's home page, "PharmaERP User Guide" (required)
  dashboard.md             order 1  <- reader shows "1 Dashboard"
  purchase.md              order 2  <- 2 Purchase
  sales.md                 order 3
  products.md              order 4
  logistic-warehouse.md    order 5
  regulatory.md            order 6
  finance.md               order 7
  reports.md               order 8
  system-settings/                  <- a section with pages inside is a folder: "9 System Settings"
    index.md               order 9  <- the section's own page (required)
    signing-in.md          order 1  <- 9.1 Signing in (a fully structured example page)
    roles.md               order 2  <- 9.2 Roles
    ...
    master-data/           order 13 <- 9.13 Master Data (a section inside a section)
      index.md
      countries.md         order 1  <- 9.13.1 Countries
      currencies.md        order 2  <- 9.13.2 Currencies
    dashboard.md           order 14 <- 9.14 Dashboard
    images/                         <- a folder that only holds images needs no index.md
      signing-in-login-page.png
page-template.md                    <- outside guide/, so it is never synced; copy it to start a page
```

- A folder is a page with children. Its own text lives in the folder's `index.md`.
- Pages inside a folder appear under that folder's page in the menu.
- **The reader numbers pages by their position in the menu** (1, 2, ... 9.1, 9.13.2). Never type numbers in a
  `title` and never write "see 9.3" in text: inserting or deleting a page renumbers everything after it. Link to the
  page instead.
- The same file name may exist in different folders (`dashboard.md` appears twice above), but every `id` must be unique
  (`dashboard` and `sys-dashboard`).
- A page with no children is a plain `.md` file. When it later needs children, move `purchase.md` to
  `purchase/index.md` and keep the `id`: its address stays `/purchase`.
- The repo may hold several products, each in its own folder. Only files inside the linked folder are synced. Ids are
  unique within one product folder.

### The standard page shape

Pages follow one shape, so readers always find things in the same place. Copy `page-template.md` (it sits next to this
file, outside `guide/`) to `guide/<section>/<page-name>.md` and give it a new unique `id`, a `title` and an `order`.

1. One short introduction paragraph with no heading above it.
2. `## Before you start`: what the reader needs first.
3. `## Step by step`: one `###` heading per task, with numbered steps.
4. `## Messages you may see`: a table of message, meaning and fix.
5. `## Good to know`: short facts and tips.

Delete sections that do not apply. The `##` and `###` headings you keep become "On this page" on the reader.
`guide/system-settings/signing-in.md` is the worked example. Its empty sections say "To be written": replace them with
real content, and do not copy that placeholder text into pages you write.

## 3. The page header

Every `.md` file must begin with this header (the `---` lines are part of it):

```markdown
---
id: inv-stock-adjustment
title: Stock Adjustment
order: 2
---
```

| Field | Required | Rules |
|---|---|---|
| `id` | yes | Lowercase letters, digits and hyphens, 3 to 64 characters. Unique in the product folder. **Never change it.** |
| `title` | no | The page title in the menu and at the top of the page. If missing, the page's single leading `# Heading` is used, then the file name. |
| `order` | no | A whole number. Position among the pages in the same folder, smallest first. Ties and missing values sort by file name. |

- No other keys are allowed. An unknown key, a non-integer `order` or a missing header fails the check.
- Choose ids that say where the page lives, such as `inv-stock-adjustment`, and keep them for ever.
- **Changing an `id` means "delete the old page, create a new one"**: the old page is proposed for removal and a new
  page starts with no version history. Only do it on purpose.
- Before you invent an id, make sure it is not taken. In `bash`: `grep -rhE "^id:" guide | sort | uniq -d` prints
  duplicates. In PowerShell: `Get-ChildItem guide -Recurse -Filter *.md | Select-String '^id:' | Group-Object Line | Where-Object Count -gt 1`.

## 4. File names and page addresses

- A page's address comes from the folder and file names: `guide/inventory/stock-adjustment.md` is read at
  `/<product>/inventory/stock-adjustment`. `index.md` takes its folder's name.
- Names use only lowercase `a-z`, digits `0-9` and hyphens `-`. They must start and end with a letter or digit and be
  at most 64 characters. So `Stock Adjustment.md`, `stock_adjustment.md` and `StockAdjustment.md` all fail the check.
- A top-level page cannot be named `search` (reserved).
- Renaming a file or folder changes the page's address but keeps the page (same `id`). Update links that pointed to it.
- No symlinks anywhere in the folder.

## 5. Writing content

### Headings

- Do not write a `# Heading` (level 1). The header `title` is the page title. A single leading `# Heading` is
  taken out of the body and used as the title, so it will not show up as a heading.
- Start sections at `##`, then `###` and `####`. The platform has three heading levels (2, 3 and 4). Deeper levels
  are flattened to level 4.
- Keep heading text unique within a page if you link to it (see anchors below).

### Supported Markdown

Headings, bold, italic, strikethrough, inline code, code blocks, bullet and numbered lists, task lists (`- [ ]`),
tables, quotes, horizontal rules, links and images. Link reference definitions work as normal links.

**Not supported, and the check fails if you use them:** raw HTML (`<div>`, `<br>`, `<img>`, comments) and footnotes
(`[^1]` with a `[^1]: text` definition). Use Markdown instead of HTML; use a sentence or a callout instead of a footnote.

### Callouts

GitHub alert syntax becomes a callout. Use `NOTE`, `TIP`, `IMPORTANT`, `WARNING` or `CAUTION`:

```markdown
> [!WARNING]
> Adjusting stock after the period is closed needs approval.
```

### Tables

```markdown
| Field | Meaning |
|---|---|
| Batch | The batch the stock belongs to |
```

### Links to other pages

Link to the file, relative to the current file, with an optional heading anchor:

| You write | It points to |
|---|---|
| `[Expiry](./batch-expiry.md)` | a page in the same folder |
| `[Invoice](../sales/invoice.md)` | a page in a sibling folder |
| `[Inventory](./inventory/index.md)` or `[Inventory](./inventory/)` | a section's page |
| `[Steps](./batch-expiry.md#steps)` | a heading on another page |
| `[Back to top](#overview)` | a heading on the same page |

- External links may use `https://`, `http://` or `mailto:` only. Other schemes fail the check.
- Do not start a link with `/`. Do not link outside the folder (`../../x.md`). Do not leave a link empty (`[a]()`).
- Link only to `.md` files that exist. A link to a missing file, or to a heading that does not exist, fails the check.
  This catches typos, so fix the link and do not remove it.

### Heading anchors

A heading's anchor is its text lowercased, with every run of characters other than `a-z` and `0-9` replaced by one `-`,
and leading and trailing `-` removed. A repeated heading in the same page gets `-2`, `-3` and so on.

| Heading | Anchor |
|---|---|
| `## Choosing a password` | `#choosing-a-password` |
| `## Sales / Invoices!` | `#sales-invoices` |
| second `## Steps` on a page | `#steps-2` |

### Images

- Put images in the repo, anywhere in the product folder (an `images/` folder next to the page is a good habit).
- Reference them by relative path with alt text: `![Adjust screen](./images/stock-adj-screen.png)`.
- Allowed: PNG, JPEG, GIF and WebP, at most 10 MB each. File names use letters, digits, `.`, `_` and `-`, and start
  with a letter or digit.
- **Put each image in its own paragraph** (a blank line before and after). Two images in one paragraph can fail the check.
- Always write useful alt text.
- AI agents: never invent a screenshot or an image path. If a screenshot is needed and does not exist, say so in your
  answer and leave the image out.

## 6. How to do common jobs

### Add a page to an existing section
1. Copy `page-template.md` to `guide/<section>/<page-name>.md` and fill in the header (new unique `id`, `title`, `order`).
2. Write the content starting at `##`, following the standard page shape in section 2.
3. Link to it from a related page or from the section's `index.md`.

### Add a new section
1. Create the folder `guide/<section>/` with an `index.md` that has its own header and an introduction.
2. Add the section's pages next to that `index.md`.
3. Link to the new section from the home page or a related section.

### Change a page
Edit the text and keep the header, especially the `id`. If you change `title` or `order`, that is a normal edit.

### Move or rename a page
1. Move or rename the file. **Keep the `id` the same.**
2. Update every link that pointed to the old path. Search the folder for the old file name.
3. Remember that the page's public address changes with its path.

### Reorder pages
Change the `order` numbers of the pages in that folder. Leave gaps (10, 20, 30) so later inserts need fewer edits.

### Delete a page
Delete the file, and remove or update links to it. Deleting a file only proposes removing the page: readers keep it
until the owner publishes the removal. The owner can restore it before then. If a change would remove more than half
of the pages at once, the sync is refused as a safety measure, and the owner has to approve it.

### Keep docs up to date with code
- Change the docs in the same pull request as the code change that makes them wrong.
- Re-read any page that mentions the behaviour you changed, including screenshots and numbered steps.
- Write what the user sees and does, and avoid wording that goes out of date quickly, like version numbers.

## 7. What happens after you merge

1. A pull request runs the `docs-check` check. It reports problems and writes nothing. Fix every problem it lists:
   each one names the file.
2. After the merge, `docs-sync` sends the folder to the platform. Changed pages become **drafts**.
3. The owner reviews them in the admin (drafts show a marker and the pull request number) and publishes.
4. **Do not edit synced pages in the admin.** The repo wins: a manual edit there is replaced the next time the repo
   changes that page, and the owner is warned. If a fix is needed, make it here.

## 8. If the check fails

The check lists each problem with the file it is about. Common causes and fixes:

| Problem | Fix |
|---|---|
| Missing or invalid header, unknown key, bad `order` | Use exactly the header in section 3. |
| Missing or duplicate `id` | Give the page a new unique `id`. |
| A file or folder name is not allowed | Rename it to lowercase `a-z`, `0-9` and `-` only. |
| A folder has no `index.md` | Add one with its own header. |
| Raw HTML or a footnote | Replace it with Markdown. |
| A link points to a missing page or heading | Fix the path or the anchor. Check the anchor rules in section 5. |
| A link leaves the folder, starts with `/` or is empty | Use a relative link to a `.md` file inside the folder. |
| A missing or unsupported image | Add the file in the right path; use PNG, JPEG, GIF or WebP under 10 MB. |
| A page's address clashes with a page the owner made by hand in the admin | Rename the file, or ask the owner to rename the admin page. |

## 9. Rules for AI agents

1. Read this whole file first. Do not guess the format.
2. Look at two or three existing pages in the same section before you write, and copy their tone and structure.
3. Never change an existing `id`. Never reuse an `id`. Generate new ids that follow the pattern of the section.
4. Every new folder gets an `index.md`. Every new file gets a full header.
5. Use only the Markdown in section 5. No HTML, no footnotes, no level-1 headings.
6. Only link to files and headings that exist. Open the target and check the heading's anchor before you write the link.
7. Do not invent product behaviour, screens, field names, numbers or screenshots. If you do not know, ask or leave a
   clearly marked question in your answer, not in the page.
8. Make the smallest change that does the job. Do not reformat or rewrite pages you were not asked to touch.
9. Do not edit anything under `.github/` unless the task is about the sync itself. Those files are protected by CODEOWNERS.
10. Do not commit secrets or large binary files.
11. When you finish, report which pages you added, changed, moved or deleted, and run the checklist below.

## 10. Checklist before you open the pull request

- [ ] Every file starts with a header that has `id`, and optionally `title` and `order`, and nothing else.
- [ ] No `id` changed, and none is duplicated.
- [ ] Every folder has an `index.md` (except folders that only hold images).
- [ ] All file and folder names are lowercase `a-z`, `0-9` and `-`.
- [ ] No raw HTML, no footnotes, no `#` level-1 heading.
- [ ] Every link points to an existing `.md` file inside the folder, and every `#anchor` matches a real heading.
- [ ] Every image exists, is PNG, JPEG, GIF or WebP, is under 10 MB, has alt text and sits in its own paragraph.
- [ ] Links to moved or deleted pages are updated.
- [ ] The docs match the code change in this pull request.
