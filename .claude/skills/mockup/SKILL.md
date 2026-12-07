---
name: mockup
description: Design with Radix. Mock up a screen in Figma using the user's Radix component kit, and/or build a Figma frame in code with matching @radix-ui/themes components. Use when the user asks to design, mock up, wireframe or sketch a screen before coding, or to implement a Figma design or URL.
argument-hint: <what to design> | <Figma frame URL to implement>
---

# Mockup with Radix: $ARGUMENTS

If the arguments contain a figma.com URL with a `node-id`, go to **Mode B**. Otherwise use **Mode A**,
then Mode B once the user approves the mockup.

Timebox: this is a live interview. A clean low-fidelity frame in about 10 minutes beats a
pixel-perfect one in 30.

## Figma files

| Role                   | File                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Mockups (scratch file) | [Tech interview – mockups](https://www.figma.com/design/oYkRWcNSHholxSS79q3mms), fileKey `oYkRWcNSHholxSS79q3mms`               |
| Radix kit (user's own) | See `radix-kit.md` next to this file. If it says the kit is not recorded, ask the user for the link once, then record it there. |

## Mode A: idea → Figma mockup

1. **Load the Figma guidance (mandatory).** Use ReadMcpResourceTool with server `claude.ai Figma`
   to read `skill://figma/figma-use/SKILL.md` and `skill://figma/figma-generate-design/SKILL.md`.
   Pass `skillNames: "resource:figma-use,resource:figma-generate-design"` to `use_figma`.
2. `create_session` with the target fileKey and a one-line goal. Reuse its `sessionId` everywhere.
3. **Get the Radix components.**
   - If the kit is a **published library**, call `search_design_system` with
     `includeLibraryKeys: [<kit library key>]`, then import with `importComponentByKeyAsync` or
     `importComponentSetByKeyAsync`, and build in the mockups file.
   - If the kit is **not published**, build on a new page named `Interview mockups` **inside the
     kit file**. Create local instances with `component.createInstance()`. Remote import only works
     for published libraries.
4. **Build** one frame per screen (1280×800 unless asked otherwise), with auto-layout throughout.
   Use only **instances** of kit components (Button, TextField, Select, Checkbox, Card, Table,
   Dialog, Badge, Callout, Tabs, SegmentedControl, …) and the kit's variables and styles. Do not
   draw rectangles that imitate components. Use realistic copy from the feature's domain. When
   relevant, put the empty, loading and error states side by side.
5. Call `get_screenshot` on each frame, show the user the frame link (with `node-id`), and iterate.

## Mode B: Figma frame → code

1. Read `skill://figma/figma-design-to-code/SKILL.md` (mandatory before `get_design_context`).
2. Call `get_design_context` with the `nodeId` from the URL (`1-2` → `1:2`),
   `clientFrameworks: "react"` and `clientLanguages: "typescript"`.
3. The returned code is a **reference**, not code to paste. Rebuild it with the repo conventions:
   `@radix-ui/themes` components, a feature folder, hooks in `<feature>.api.ts`, persisted client
   state in `<feature>.store.ts`, and tests (see `CLAUDE.md`).
4. Map the kit to code one to one:

| Figma (Radix kit)         | Code (`@radix-ui/themes`)                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Button / Icon button      | `Button` / `IconButton` (`variant`, `size`, `color`, `loading`)                                  |
| Text field / Text area    | `TextField.Root` (+ `TextField.Slot` for icons) / `TextArea`                                     |
| Select                    | `Select.Root` › `Select.Trigger` + `Select.Content` › `Select.Item`                              |
| Checkbox / Radio / Switch | `Checkbox` / `RadioGroup.Root` + `RadioGroup.Item` / `Switch`                                    |
| Segmented control / Tabs  | `SegmentedControl.Root` + `.Item` / `Tabs.Root` + `.List` + `.Trigger` + `.Content`              |
| Card / Inset              | `Card` / `Inset`                                                                                 |
| Table                     | `Table.Root` › `Table.Header`/`Table.Body` › `Table.Row` › `Table.ColumnHeaderCell`/`Table.Cell` |
| Dialog / Alert dialog     | `Dialog.*` / `AlertDialog.*`                                                                     |
| Dropdown / Context menu   | `DropdownMenu.*` / `ContextMenu.*`                                                               |
| Badge / Callout / Avatar  | `Badge` / `Callout.Root` + `.Icon` + `.Text` / `Avatar`                                          |
| Tooltip / Popover         | `Tooltip` / `Popover.*`                                                                          |
| Spinner / Skeleton        | `Spinner` / `Skeleton`                                                                           |
| Heading / Text / Link     | `Heading` / `Text` / `Link`                                                                      |
| Icons                     | `@radix-ui/react-icons` (same names as the Figma Radix Icons set)                                |

5. **Tokens.** Spacing props follow the space scale `1`–`9` (4, 8, 12, 16, 24, 32, 40, 48, 64 px).
   Colors use Radix scale names (`color="red"`, `"gray"`, …). Set the accent, gray, radius and
   scaling once in `<Theme>` (`apps/web/src/main.tsx`) so they match the kit.
6. Finish with `bun run check`, then suggest `/pipeline`.
