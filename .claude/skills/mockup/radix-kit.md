# The user's Radix kit in Figma

**Status: recorded on 2026-12-08.**

- **File URL and fileKey:** [Radix Themes (Community)](https://www.figma.com/design/EBHWI09XEZtBREbG8l0j5N/Radix-Themes--Community-), fileKey `EBHWI09XEZtBREbG8l0j5N` (William's copy of the community kit).
- **Published as a library? No.** On 2026-12-08 it was not among the libraries available to the
  mockups file. So `/mockup` Mode A builds on a page named `Interview mockups` **inside this kit
  file**, with local instances (`component.createInstance()`). The scratch mockups file can't
  use the kit until it is published.
- **Pages worth knowing** (one page per component, page id in brackets):
  - Layout and content: Card (`612:41399`), Data List (`1515:73575`), Table (`612:41411`),
    Tabs (`612:41422`), Tab Nav (`1391:62620`), Separator (`612:41413`)
  - Actions: Button (`5:3199`), Icon Button (`612:41405`), Dropdown Menu (`612:41403`)
  - Forms: Text Field (`612:41421`), Text Area (`612:41420`), Select (`612:41414`),
    Checkbox (`612:41400`), Radio Group (`612:41416`), Segmented Control (`1511:69361`),
    Switch (`612:41410`), Slider (`612:41412`)
  - Feedback: Badge (`612:41393`), Callout (`612:41398`), Dialog (`612:41402`),
    Alert Dialog (`612:41397`), Progress (`1523:9097`), Spinner (`1345:77918`),
    Skeleton (`1391:67352`), Tooltip (`612:41419`)
  - Typography: Text (`800:3748`), Heading (`817:417`), Link (`823:1797`), Code (`823:1794`)
  - Icons (`1:4`); theme pages: Overview (`823:1800`), Color (`1:3`), Layout (`823:1823`)
- **Theme settings to mirror in `<Theme>`:** none recorded beyond the Radix defaults. The code
  uses `accentColor="indigo"`, `grayColor="slate"`, `radius="medium"`, `scaling="100%"`, light.
  If the kit's theme changes, update `<Theme>` in `apps/web/src/main.tsx` (§15).
