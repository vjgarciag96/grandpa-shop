# Visual guidelines

Grandpa Shop presents a physical binder on a desk. The cover and spine are flat black, the pages frame the catalogue artwork, and the controls follow the OS's light or dark scheme. Use [tokens.json](tokens.json) for colour, type, shape, spacing, and motion.

## Colour

Blue-Eyes-inspired sapphire marks the main action and selection, on parchment surfaces. Every colour role has one job, and [tokens.json](tokens.json) holds each role twice: in `color.light` and in `color.dark`. Gold is only the foil mark, never a control.

| Token | Use |
| --- | --- |
| `primary`, `onPrimary` | A filled action and its label; text actions; the focus ring; the aim outline; a selected pocket's ring and its check badge; the edge a held card will turn the spread from. |
| `primaryContainer`, `onPrimaryContainer` | A held printing, an empty pocket a drag would drop into, the selection bar, the Last opened mark, the app mark, and their content. |
| `selectedContainer`, `onSelectedContainer` | A selected filter toggle and its label and check. Nothing else. |
| `neutralContainer`, `onNeutralContainer` | Tonal controls and their labels; an empty pocket's plus circle; the placeholder behind a card image. |
| `disabledContainer` | The muted fill of a disabled filled, tonal, or selected control. Its label is `onSurface` at 54%. |
| `error`, `onError` | Danger text, a danger fill and its label, error messages, and a filed copy about to leave the binder by drag. |
| `surface` | The page behind the desk and the shelf. |
| `surfaceContainer` | The catalogue panel, dialogs, and the shelf's case. |
| `surfaceBright` | Items inside a container: result and printing rows, fields, search, the message box, and a copy's printing block. |
| `onSurface`, `onSurfaceVariant` | Main text, and a focused pocket's ring; supporting text and standard icon glyphs. |
| `outline` | Control and field edges, an outlined action's edge, an empty pocket's dashed edge, and an unselected filter toggle's edge. |
| `outlineVariant` | Quiet dividers only. It is decorative and carries no meaning. |
| `binderBoard`, `onBinderBoard` | The cover, the spine, the shelf spines, and the dialog backdrop at 54%; a spine's name. |
| `binderPage`, `binderPocket` | A binder page, and an empty pocket's fill. |
| `shelfBoard` | The boards of the shelf the binders stand on. It carries no text. |
| `foil` | A decorative rarity mark beside its text label. |

`contrast` in [tokens.json](tokens.json) lists the pairs that meet a floor in both schemes, and a Node test checks them against floors it pins itself:

- `contrast.text`, text on its background: at least 4.5:1;
- `contrast.outline`, an outline, the focus ring, or the selection ring against the surface next to it: at least 3:1;
- `contrast.surface`, neighbouring surfaces, such as the page and a panel, a panel and a row, or a disabled fill and an enabled one: at least 1.15:1.

A new role goes in a pair. Only `foil` and `outlineVariant` carry no meaning and stay out of every pair.

## Dark

Dark follows the OS `prefers-color-scheme` setting. There is no switch in the app. The web build writes both colour sets into the page head, so the first paint already uses the right one, and native selects, number inputs, and scrollbars follow the scheme too.

In dark, the binder board stays near-black and the pages become a dim parchment, `binderPage`, with darker pockets. Surfaces step up in lightness from the page to a panel to a row. `primary` turns to a light sapphire with dark labels on it. Card images are never tinted or dimmed.

## Typography

Use the system sans-serif stack in `typography.body`. No font file ships. Use the headline or title large for the binder's name on the desk, the title for a dialog heading, the body styles for card labels and descriptions, and the small label style for pocket destinations and the catalogue's announcement. An opened card or set's name in the catalogue uses title large. Ship a font file only with a dependency decision.

## Layout

`space.slot` (8px) is the spacing unit for anything the layout tokens below do not name. Card corners use `radius.cardPx`.

Each binder has a 2×2, 3×3, or 4×4 grid of pockets on `page`, with `layout.pagePaddingPx` inside its edge and `layout.pocketGapPx` between pockets. Each pocket fills its grid column and keeps the card's shape, `layout.pocketAspect` (59 by 86 mm). One pocket is one slot: it holds one copy or is empty.

A spread is what an open binder shows (see Spread in [CONTEXT.md](../CONTEXT.md)): two facing pages, with the spine between them, `layout.spinePx` wide, on boards that show `layout.boardPaddingPx` around the pages. The first spread has only its right page and the last spread of an even-paged binder only its left page. The missing side shows bare boards, not an empty page.

Below a viewport width of `layout.stackBelowPx`, the pages of a spread stack, left page first, and the spine is not drawn.

A filled slot shows the card's image in its pocket and nothing else. The rarity, set code, and condition belong to the copy's detail, which opens from the slot. An empty slot shows `binderPocket` with a dashed `outline` edge `layout.emptySlotStrokePx` wide and a plus in a `neutralContainer` circle.

## Shelf

The app opens on the shelf (see Shelf in [CONTEXT.md](../CONTEXT.md)), never straight into a binder. Its head is the same small brand as the desk's: the app mark, `space.slot * 4` square in `primaryContainer`, and "Grandpa Shop" in body-small at weight 600 in `onSurfaceVariant`. Ten quick taps on the mark open App version.

- **Case.** The shelf stands in a case: an area of `surfaceContainer` with `radius.surfacePx`, under the head. At its top, the heading counts the binders in title-large, such as "Binder shelf · 4 binders", with the count in `onSurfaceVariant`; the list itself is still named "Binder shelf". The note "Cards you place are kept in this browser for now." sits right under the heading, in body-small `onSurfaceVariant`.

- **Boards.** The binders stand on boards in `shelfBoard`, `space.slot * 2` deep, each spanning the full width like a bookcase. When the binders do not fit on one board they wrap onto the next, so the page never scrolls sideways. Every board has the same height: a spine plus `space.slot * 3` of headroom.
- **Spines.** Each binder is one spine, `layout.shelfSpineWidthPx` by `layout.shelfSpineHeightPx`, in `binderBoard` with its name in `onBinderBoard`, in shelf order with `space.slot` between them. The name is the only content. It reads top to bottom along the spine in the body-small style at weight 600, and a name too long for the spine is cut off with an ellipsis. The spine's accessible name and tooltip are always the full name. The top corners use half of `radius.cardPx`. Choosing a spine opens that binder at page 1 with the catalogue closed and focus on the binder's name. Back to shelf, and the brand at the start of the desk head, return to the shelf with focus on that binder's spine (see Desk head).
- **Last opened.** The binder opened last carries a small "Last opened" label over the foot of its spine, in `primaryContainer` and `onPrimaryContainer`, label-small, reading along the spine. The label describes the spine. It does not open the binder or take focus when the shelf loads.
- **New binder.** After the last spine, on the same board, stands a spine-sized spot with no fill, a dashed `outline` edge `layout.emptySlotStrokePx` wide, a plus in a `neutralContainer` circle, and "New binder" along it in `onSurfaceVariant`. It opens the New binder dialog, which names the binder and sets its pockets per page and pages. A new binder goes to the end of the shelf and opens. Closing the dialog returns focus to New binder.

## Desk head

An open binder's head leads with the binder's name. From the start:

- **Brand.** The app mark and "Grandpa Shop", small, as on the shelf. In a binder they are one button, an icon-coloured pill `layout.minTargetPx` tall like any other control, that goes home to the shelf. Its accessible name is "Grandpa Shop", inside the level-1 heading, and its tooltip is "Back to shelf". On a narrow desk (below 56rem) it shows only the mark; the name is hidden from sight but stays the button's name.
- **Back to shelf.** An icon control showing a back arrow (a shaft with an arrowhead, distinct from the spread-turn chevrons), named and titled "Back to shelf".
- **Binder name.** The level-2 heading and the largest text in the head, in `onSurface` at weight 500: the headline, down to title large on a narrow window, on one line. A name too long for the room is cut off with an ellipsis and keeps its full text as a tooltip. It takes focus when the binder opens.
- **Binder settings.** An icon control with a gear glyph, named and titled "Binder settings".
- **Add cards**, the filled action with a leading plus, then **Select**, tonal.
- **Turns.** Previous spread and Next spread as tonal icon controls around the position, such as "Pages 2–3", in body-small `onSurfaceVariant` at weight 600 in tabular figures. They have no track behind them.

Where the desk is at least 56rem wide, all of this is one row, and the name takes the room left over. On a narrower desk, which includes a phone, the head is a grid of two rows of controls that never wraps to a third:

1. the brand, Back to shelf, the binder name with the position under it, and Binder settings at the end;
2. Add cards and Select side by side, with `space.slot * 1.5` of side padding, then Previous spread and Next spread at the end.

On a 390×844 phone the spread starts at most 150px from the top.

While selecting, the selection bar takes the place of Back to shelf, the binder name, Binder settings, Add cards, and Select, like an Android contextual bar: the binder name is hidden until selecting ends, and the spread-turn controls stay. The hidden controls keep their room, so the head never changes height. On a laptop's one-row head the brand stays and still goes home. On a narrow desk the bar's tint is one block over both rows and the full width of the head, reaching `space.slot` into the desk's side padding, and the turn controls stay at the end of the second row, on the tint. A disabled turn there keeps an `onSurface` edge at 12%, since its muted fill all but vanishes on the tint. When the first row cannot hold the bar, its last controls wrap onto the second row, before the turn controls. Where the desk is below 32rem, as on a phone, the bar's buttons have `space.slot` of side padding, so the count and both page buttons keep to the first row and what wraps stays clear of the turn controls, in wider fonts too. There the brand is hidden while selecting, so Done comes first on the way home. The position is hidden from sight, since the page buttons name the pages shown, but it is still read and still announces each turn.

## Binder page-turn

- A turn moves one spread. It starts from a previous or next control, the left or right arrow key, a horizontal swipe on the spread of at least `motion.swipeThresholdPx`, or a dragged card held at a turn edge of the binder. Each turn edge is a band `layout.turnEdgePx` wide and the board's full height, measured in from the left or right side of the board: the left one turns back, the right one forward. Once the pointer has stayed in a band for `motion.dragTurnDwellMs`, the spread turns. While the pointer stays, the next wait starts when the turn completes, so it turns one spread per wait until the first or last spread.
- The arrow keys turn only while a binder is open, no dialog is open, and focus is not in a text field, so typing in a search never turns the binder and the shelf never turns one.
- There is no turn before the first spread or after the last. The control for it is disabled.
- The turn lasts `motion.pageFlipMs` on `motion.easing`. The page lifts from the gutter. The boards stay still.
- When the pages are stacked there is no gutter to lift from: the turn cuts. Swipe still turns.
- Reduced motion, or a user setting that asks for less motion, cuts to the destination spread, forward or back. It does not play the flip.
- Web and Android both follow this timing. Neither invents its own duration.

## Components

Use pill shapes for filled, tonal, and outlined actions, circles for icon controls, and `layout.minTargetPx` for their touch targets. Use the filled action for the main action of a dialog, tonal actions for secondary choices, outlined actions for choices on a tinted bar, and text actions for back or remove. A back action leads with the one back arrow, a shaft with a chevron head, never a "←" glyph; the spread-turn controls use a chevron alone. Search uses a full-radius surface with a leading search symbol and a trailing clear button when there is text. Card and printing rows place the identifying label above or beside the supporting information.

| Variant | Colours | Disabled | Where |
| --- | --- | --- | --- |
| Filled | `primary`, `onPrimary` label | `disabledContainer` fill, label at 54% | Add cards, Save binder, Create binder, a move's confirm, such as Move 2 pages |
| Tonal | `neutralContainer`, `onNeutralContainer` label | as filled | Select, Replace, Try again, Reload |
| Outlined | no fill, `outline` edge `layout.emptySlotStrokePx` wide, `primary` label; `onPrimaryContainer` on the selection bar | edge `onSurface` at 12%, label at 54% | The selection bar's page buttons and Clear, Place all N |
| Text | no fill, `primary` label; `onPrimaryContainer` on the selection bar | no fill, label at 54% | Cancel, Done, Back to results, Move empty pages to the back, Compact binder, a filter's Clear |
| Icon | no fill, `onSurfaceVariant` glyph, a circle | no fill, glyph at 54% | Close, clear search, Back to shelf, Binder settings |
| Icon and tonal | as tonal, a circle | as filled | Previous spread, Next spread |
| Danger | no fill, `error` label | no fill, label at 54% | Clear binder, Remove from slot, a clear's confirm |
| Filter toggle | no fill, `outline` edge, `onSurfaceVariant` label; pressed: `selectedContainer`, `onSelectedContainer` label, leading check `space.slot` × 0.75 clear of the label, no edge | edge `onSurface` at 12%, label at 54%; pressed: `disabledContainer` fill | Rarity and Print run toggles |

A disabled control keeps its shape and only mutes its colours: a text action stays a text action with no fill, and a pill stays a pill. Each variant names its own disabled fill and edge. Hover and press mix 8% and 12% of the control's label colour into its fill.

Dialogs use `radius.dialogPx` and `surfaceContainer`. At short heights, compact the controls and allow the dialog itself to scroll if they need more room.

## Catalogue panel

Cards are added from a catalogue panel, not from a dialog per pocket. The panel stays open while you fill the binder, and the binder stays usable beside it: the spread still turns, and a filled pocket still opens its copy's detail.

### Opening and placement

- An "Add cards" filled action with a leading plus sits in the desk head, before Select and the turn controls. It opens the panel with no target. Tapping an empty pocket while the panel is closed opens it with that pocket as the target.
- At or above `layout.panelBesideFromPx` the panel is a column `layout.panelWidthPx` wide on the right of the binder, as tall as the viewport, on `surfaceContainer` with `radius.surfacePx`. The binder shrinks so that the whole spread and the panel are visible together, with no horizontal scroll. Pockets keep `layout.pocketAspect`. With a 4×4 grid, the available width after any vertical scrollbar must fit eight pockets of `layout.minTargetPx` across the two facing pages, plus their gaps, the binder, desk spacing, and the panel.
- Below the beside-panel threshold for the binder’s grid, the panel is a bottom sheet `layout.sheetHeightPercent` of the viewport tall, with `radius.dialogPx` on its top corners. The binder scrolls above it, and the desk gets the same space at its bottom so every pocket can be scrolled clear of the sheet.

### Head and results

- The panel head says where the next printing goes, and holds the close button:
  - with a target: "Adding to page 1, slot 3", or "Replacing Dark Magician" when the target is a filled pocket being replaced;
  - with nothing targeted or held: "Add cards", with the hint "Pick up a printing, then choose an empty slot";
  - while holding: "Holding TLM-EN001", with the hint "Choose an empty slot".
- The panel stands out from the page as `surfaceContainer` on `surface`; the bottom sheet adds a shadow above it.
- Under the head, the announcement says what the last placement did, such as "Placed 11 printings from page 1, slot 1 to page 2, slot 2.", or why a Place all was refused, such as "Only 4 empty slots from page 1, slot 1 to the end of the binder; 85 printings are listed." It is in `primary` at `typography.labelSmallPx`, and always two lines tall, empty or not, so the list under it never moves. Those messages, and a replacement such as "Placed LOB-EN119 in page 1, slot 1, replacing SDY-006.", fit whole on a 320 px phone; anything longer is clamped to two lines on screen and still announced in full.
- Search sits under the announcement, and results scroll beneath it. A count names only what was found, such as "1 card found", "2 sets found", or "1 set and 2 cards found", never "0 sets". Matching sets come first, under a "Sets" label, then matching cards under "Cards".
- A set row shows the set name above its prefix and printing count, such as "TLM · 85 printings". Opening it shows the set's printings in set-code order. Above them, at the top of the same scroll area, sit Back to results and a plain-text summary: the set name in title-large and "TLM · 85 printings" under it in `onSurfaceVariant`, with no fill. The opened set takes the place of search. Back to results and the summary scroll away with the printings, so in the bottom sheet the list gets the whole scroll area, while the panel head and the announcement stay put.
- An opened set with two or more rarities shows a "Rarity" group of toggle buttons above its printings, one per rarity with its count, Common, Rare, Super Rare, Ultra Rare, and Secret Rare first, then the rest alphabetically. An unselected toggle has an `outline` edge and no fill. A selected toggle is `selectedContainer` with a leading check, so it never looks like a tonal action; `primaryContainer` stays for a held printing. While any is selected, a text "Clear" action sits beside the label.
- An opened set with two or more print runs shows a "Print run" group under the Rarity group, alike in look and behaviour, one toggle per print run in set-code order, such as "LOB- 126", "LOB-E 103", and "LOB-EN 129". Each group counts what the other group leaves, and a toggle with nothing left stays, showing 0. While a rarity or print run is chosen, "11 of 85 printings" shows under the groups. Under the count, a full-width outlined "Place all N" files the N listed printings; it is never filled or tonal, so it never reads as a selected toggle.
- A card row shows the card's name above its kind and printing count, such as "Monster · 3 printings". It opens to that card's printings inside the panel, in place of search, under the same Back to results and plain-text summary: the card's name over its type.
- A printing row shows the card's thumbnail, then its name in bold: the card's name in a set, or the set's name in a card. Under it, one line gives the set code and rarity, such as "TLM-EN001 · Common". Its accessible name is those two lines in order, such as "Ancient Sphinx TLM-EN001 · Common".

### Picking up and placing

Printing rows and pockets are buttons, so each step works by tapping, by clicking, or with Enter or Space on the focused control. The aim outline below is drawn inside a pocket's edge. Keyboard focus on a pocket is a ring outside its edge, offset by `layout.aimStrokePx`, in `onSurface`, so a focused pocket stands out from the other aimed pockets.

- With a target, choosing a printing places it in the target at once. The target clears.
- With no target, choosing a printing picks it up. The row turns `primaryContainer`. Choosing the held row again, or pressing Escape, puts it down. Choosing another row holds that one instead.
- While holding, every empty pocket shows a `primary` outline `layout.aimStrokePx` wide. Choosing one places the held printing there and puts it down.
- With nothing held, choosing an empty pocket makes it the target. The target shows the same outline, including a filled pocket being replaced. Escape clears it. With nothing held or targeted, Escape does nothing.
- Closing the panel puts down what is held and clears the target.
- A filled pocket never takes a printing from the panel by tap or keyboard, except the one being replaced. While holding, choosing a filled pocket keeps holding, opens nothing, and says "Page 1, slot 2 is filled". A filled pocket shows no outline, except the one being replaced.
- Every placement is announced in words, such as "Placed TLM-EN001 in page 1, slot 3". A placement that replaces a copy names it, whether it comes from the copy's detail or from a drag: "Placed LOB-EN119 in page 1, slot 1, replacing SDY-006".

## Dragging

### Both

- While dragging, the card's full image follows the pointer at the size of a pocket on the open spread, with `radius.cardPx`, at `layout.dragGhostOpacity` so the pocket beneath shows through. It stays held at the point where it was grabbed, so a copy's card starts exactly over its pocket.
- The drop target is the pocket the card covers most, empty or filled, on the open spread; on equal cover the earlier page and slot win. Only the part of a pocket you can see counts, and a pocket counts only when that part covers at least `layout.dropMinCoverShare` of the card, so a graze never arms a drop. If the pocket covered most cannot take the drag (below), there is no target: a neighbouring pocket never wins instead.
- An empty target fills with `primaryContainer`. A filled target shows the `primary` outline `layout.aimStrokePx` wide, inside its edge. Other filled pockets show nothing.
- A release drops only on the pocket shown as the target at that moment. When the spread turns mid-drag, no pocket is a target until the pointer moves again after the turn completes.
- A turn keeps the card held, whether a turn edge, the arrow keys, or the controls made it.
- Holding the card with the pointer in a turn edge turns the spread after `motion.dragTurnDwellMs` (see Binder page-turn). The pointer decides whether it is in a band, not the card. A band counts only when a turn that way exists, no turn is in flight, and the card still touches the binder, so a card off the binder never turns the spread. The spine is never in a band, and neither is the part of a band under the bottom sheet. Moving inside the band keeps the wait; leaving the band ends it.
- A pocket the card covers while the pointer is in a band is still the target, and a release before the wait ends drops there.
- While the wait runs, the outer edge of the open page on that side shows a `primary` bar `layout.aimStrokePx` × 2 wide, inside the page's edge and its full height. Stacked pages both show it on that side. It has no motion and says nothing; the turn is announced by the position, like any other turn.
- From the moment a turn starts until it completes, no pocket is a target and the card is never off the binder: a release then drops nothing, removes nothing, and ends the drag.

### Dragging a printing

- Dragging a printing is offered only while the panel is beside the binder. In the bottom sheet, pick up and place is the way to add a card.
- A press on a printing becomes a drag once the pointer moves `motion.dragStartPx`. A shorter movement is a tap.
- While dragging, every empty pocket shows the `primary` outline, as when holding.
- Any pocket can be the target of a mouse or pen drag. In a touch drag, a filled pocket covered most is no target, so it shows nothing.
- Releasing on an empty target places the printing there and announces it.
- Releasing a mouse or pen drag on a filled target files a new Near Mint copy of the printing there, and the copy that was there leaves the binder, as with Remove. There is no confirmation. The replace is announced as "Placed LOB-EN119 in page 1, slot 1, replacing SDY-006". A touch drag never replaces a copy.
- Releasing with no target, off the binder included, pressing Escape, letting go of the primary button, or releasing another button drops nothing. There is no animation back to the panel.

### Dragging a filed copy

- A filed copy can be dragged with a mouse or pen, with the panel open or closed. Touch never drags a copy: a touch press opens its detail, and a touch swipe turns the spread.
- A press on a copy becomes a drag once the pointer moves `motion.dragStartPx`. A shorter movement is a tap, which opens its detail. If the spread turns before the press becomes a drag, the press ends: its pocket is no longer under it, so the release opens nothing.
- While dragging, every empty pocket on the open spread shows the `primary` outline.
- The copy's own pocket is never a target: while the card covers it most, nothing is lit and a release changes nothing.
- Releasing on an empty target on the open spread, from any page, moves the copy there. The original pocket becomes empty, the copy keeps its printing and condition, and the move is announced as "Moved SDY-006 to page 1, slot 3".
- Releasing on a filled target swaps the two, wherever the copy's own pocket now is. Each keeps its printing and condition. The swap is announced as "Swapped SDY-006 to page 1, slot 2 and LOB-EN005 to page 1, slot 1".
- The binder is the open pages and the spine, as far as you can see them. The card is off the binder once no part of it touches them. The board around the pages, the bare inside cover on the first or last spread, the catalogue panel, and the bottom sheet are off the binder.
- While the card is off the binder, the copy's own pocket shows as empty and the card shows at `layout.dragGhostRemovingOpacity` with the `error` outline `layout.aimStrokePx` wide, inside its edge. Bringing the card back over the binder restores the normal look.
- Releasing with the card off the binder takes the copy out of the binder, as with Remove. There is no confirmation and no undo. The removal is announced as "Removed SDY-006 from page 1, slot 1". A replace target on that pocket stays the target, now empty.
- Releasing with no target while the card still touches the binder, such as in a gap between pockets or over the spine, pressing Escape, letting go of the primary button, releasing another button, or opening a copy's detail changes nothing. A copy dragged off the binder after a turn is removed from its own pocket, on whichever page that is. After Escape the copy stays where it was and the spread stays where it turned to.
- The copy's own pocket looks as it does on any spread while it is open. When it is not on the open spread, nothing marks it.

## Clearing

Clearing empties many pockets at once. The cleared copies leave the binder, as with Remove. There is no unfiled list and no undo.

- A danger text "Clear binder" action sits in Binder settings, below Move empty pages to the back, after its own `outlineVariant` divider. It is disabled while the binder holds no copies.
- Every clear first asks in a confirmation dialog stacked over what opened it. Its title names what is cleared, such as "Clear Binder 1?", and its body says "11 copies leave the binder. This can't be undone." A text "Cancel" comes first and a danger "Clear 11 copies" last. Focus starts on the close button. Escape, Cancel, or the close button closes only the confirmation and returns focus to what opened it.
- Confirming closes the confirmation and Binder settings, returns focus to Binder settings, and keeps the open spread. The clear is announced as "Cleared 11 copies from the binder." A clear of one copy is announced as its Remove would be: "Removed SDY-006 from page 1, slot 1".
- A tonal "Select" after Add cards starts selecting copies with none selected, and moves focus to the selection bar. Ctrl+click or Cmd+click on a filled pocket starts selecting with that pocket. Select is disabled while the binder holds no copies.
- While selecting, the selection bar takes the place of Back to shelf, the binder name, Binder settings, Add cards, and Select in the desk head; the brand and the spread-turn controls stay (see Desk head). Both share one cell as large as the larger of them, so the swap never changes the head's height or the binder's size. The bar is a contextual bar in the selection colour: `primaryContainer` at `radius.surfacePx`, with `space.slot` of side padding, and its tint reaches half a `space.slot` above and below its controls without taking room. On a laptop's one-row head it hugs its controls and ends after Done, and the page shows beyond it; on a narrow desk it covers the whole head (see Desk head). It reads "3 selected" in `onPrimaryContainer`, weight 600, tabular figures, then an outlined Select page button for each page the open spread shows, an outlined "Clear" at least `space.slot * 9` wide, disabled at 0, and a text "Done", all labelled in `onPrimaryContainer`. The `outline` edge keeps 3:1 against `primaryContainer`. Selection is sapphire like a held printing, but the two never show together, since selecting puts the printing back. So that the bar is no wider than the tools it replaces in any binder, it keeps a gap of `space.slot`, its buttons have `space.slot * 1.5` of side padding, its page buttons show "Page 2", and the spoken names stay "Select page 2" and "Clear selected".
- A tap, click, Space, or Enter on a filled pocket selects it or takes it out. Its label stays the pocket's label, and it is a pressed toggle. A selected pocket shows a `primary` ring `layout.aimStrokePx` × 2 wide inside its edge, over the card, and a `primary` check badge in its top corner. The catalogue aim also uses `primary`, but it never shows while selecting. Empty pockets can't be selected: they lose their plus and hover, and a press on one does nothing.
- Select page adds every copy on that page to the selection; pressing it again takes none out. It is disabled on a page with no copies. Each page button is as wide as "Page 200", the widest label any binder can show. Wherever the first row holds the bar, a one-page spread keeps the second button's room, and its one page button spans that room too, with its label centred, so turning never moves Clear and no hole opens before it. On a desk below 32rem, where the bar may take two rows anyway, the room goes and Clear follows the one page button directly. A turn that removes or disables the focused page button moves focus to the arriving spread's first enabled page button, or to Done. When the selection is exactly every copy on one page, the confirmation is titled "Clear page 1?" and the clear is announced as "Cleared 9 copies from page 1."; a page of one copy is still announced as its Remove would be.
- While selecting, nothing opens a copy's detail, targets a pocket, or places a printing, and a drag moves no copy. The catalogue closes and any held printing is put back when selecting starts. A selection lasts across spread turns.
- Delete or Backspace, outside a text field, or Clear (named "Clear selected") asks to clear the selection, titled "Clear 3 copies?". Confirming announces "Cleared 3 copies." and keeps selecting with none selected; focus returns to what asked: to the pocket Delete was pressed on, now empty, or to Done when Clear selected asked, since it is now disabled. Escape or Done ends selecting with the binder unchanged and focus on Select, or on Add cards when a clear has emptied the binder and disabled Select.

## Empty pages

Moving empty pages to the back closes every gap in a binder at once. Each page that holds at least one copy keeps its order and each copy keeps its slot on its page; every empty page goes after them. No copy leaves the binder, the capacity stays, and copies keep their slots; packing them into empty slots is Compacting. There is no undo.

- A text "Move empty pages to the back" action sits in Binder settings, below the capacity form, after an `outlineVariant` divider, and above Clear binder, outside the danger zone. It is disabled when no empty page sits before a page holding copies: in an empty binder, a full one, or one whose empty pages are all at the back already.
- It first asks in a confirmation stacked over Binder settings. The title counts only the empty pages that will move, such as "Move 2 empty pages to the back?", and the body says "The 38 pages with copies become pages 1–38, in the same order. This can't be undone.", or "The page with copies becomes page 1. This can't be undone." when only one page holds copies. A text "Cancel" comes first and a filled "Move 2 pages" last. Focus starts on the close button. Escape, Cancel, or the close button closes only the confirmation and returns focus to the action.
- Confirming closes the confirmation and Binder settings, returns focus to Binder settings, and keeps the open spread, which now shows other pages. A catalogue target is dropped, since its pocket now holds other content; a held printing stays held. The move is announced as "Moved 2 empty pages to the back. Pages with copies are now 1–38.", or "… The page with copies is now page 1." when only one page holds copies.

## Compacting

Compacting closes every gap in a binder at once. Each copy that sits after an empty slot shifts back, so the binder's copies fill its first slots in the order they were in, page 1 slot 1 first, and every later slot is empty. No copy leaves the binder, each keeps its printing and condition, and the capacity stays. Compacting is one Undo step.

- A text "Compact binder" action sits in Binder settings, right below Move empty pages to the back and above Duplicate binder, outside the danger zone. It is disabled when no copy sits after an empty slot: in an empty binder, a full one, or one whose copies already fill its first slots.
- It first asks in a confirmation stacked over Binder settings. The title counts only the copies that change slot, such as "Move 79 copies up to close the gaps?", and the body says "The 83 copies fill page 1, slot 1 to page 10, slot 2, in the same order.", or "The copy moves to page 1, slot 1." when the binder holds one copy. A text "Cancel" comes first and a filled "Move 79 copies" last. Focus starts on the close button. Escape, Cancel, or the close button closes only the confirmation and returns focus to the action.
- Confirming closes the confirmation and Binder settings, returns focus to Binder settings, and keeps the open spread. A catalogue target is dropped, since its pocket now holds other content; a held printing stays held. The move is announced as "Moved 79 copies up to close the gaps. Copies now fill page 1, slot 1 to page 10, slot 2.", or "Moved 1 copy up to close the gaps. The copy is now in page 1, slot 1." when the binder holds one copy. Undo puts back every gap and announces "Undid: Moved 79 copies up to close the gaps. …".

## What clients must not do

- Hard-code a colour, a font, a size, or a duration that is already a token.
- Ship a page-turn that ignores reduced motion.
- Treat this folder as optional. If the spec and the screen disagree, the spec is wrong or the screen is. Fix the one that is wrong. Do not leave both.
