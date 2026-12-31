# Osmium UI development notes

## December 2026 review

Check the draft links for the latest state of each change. The sections below describe combinations worth testing and work left to do.

### Drafts at the time of the review

| Pull request | Change |
| --- | --- |
| [#38](https://github.com/L-K-M/osmium-ui/pull/38) | Fix scroll bar track press and list header wheel |
| [#39](https://github.com/L-K-M/osmium-ui/pull/39) | Highlight menu bevel rows at menu ends |
| [#40](https://github.com/L-K-M/osmium-ui/pull/40) | Fix dimmed slider and inactive control states |
| [#41](https://github.com/L-K-M/osmium-ui/pull/41) | Keep menus inside the viewport |
| [#42](https://github.com/L-K-M/osmium-ui/pull/42) | Add multiple selection to list views |
| [#43](https://github.com/L-K-M/osmium-ui/pull/43) | Release balloons when their target leaves the page |
| [#44](https://github.com/L-K-M/osmium-ui/pull/44) | Close pop-up menus from code and when their button goes away |
| [#45](https://github.com/L-K-M/osmium-ui/pull/45) | Match menu keys on non-Latin layouts |
| [#46](https://github.com/L-K-M/osmium-ui/pull/46) | Keep bevel icons and narrow button titles on whole pixels |
| [#47](https://github.com/L-K-M/osmium-ui/pull/47) | Add disclosure triangles and tree rows to list views |
| [#48](https://github.com/L-K-M/osmium-ui/pull/48) | Handle alerts with no message |
| [#49](https://github.com/L-K-M/osmium-ui/pull/49) | Add radio buttons drawn from the Mac OS 8 guidelines |
| [#50](https://github.com/L-K-M/osmium-ui/pull/50) | Add movable modal dialogs |
| [#51](https://github.com/L-K-M/osmium-ui/pull/51) | Add disclosure triangles drawn from the Mac OS 8 guidelines |
| [#52](https://github.com/L-K-M/osmium-ui/pull/52) | Start under strict CSP and retry refused fonts |
| [#53](https://github.com/L-K-M/osmium-ui/pull/53) | Add little arrows beside a number field |
| [#54](https://github.com/L-K-M/osmium-ui/pull/54) | Add destroy to tab controls |
| [#55](https://github.com/L-K-M/osmium-ui/pull/55) | Readable menu highlight text on light accents |
| [#56](https://github.com/L-K-M/osmium-ui/pull/56) | Add submenus to pulldown menus |
| [#57](https://github.com/L-K-M/osmium-ui/pull/57) | Draw the mixed checkbox state from the HIG |
| [#58](https://github.com/L-K-M/osmium-ui/pull/58) | Fit long and empty window titles inside the frame |
| [#59](https://github.com/L-K-M/osmium-ui/pull/59) | End scroll bar presses when the bar leaves the page |
| [#60](https://github.com/L-K-M/osmium-ui/pull/60) | Fit the menu bar to narrow pages |
| [#61](https://github.com/L-K-M/osmium-ui/pull/61) | Give the demo progress bar its role and value |
| [#62](https://github.com/L-K-M/osmium-ui/pull/62) | Add destroy() to the menu bar handle |
| [#63](https://github.com/L-K-M/osmium-ui/pull/63) | Make window boxes usable by keyboard and touch |
| [#65](https://github.com/L-K-M/osmium-ui/pull/65) | Let a page ask before its native window closes |
| [#66](https://github.com/L-K-M/osmium-ui/pull/66) | Share install and appearance across library copies |
| [#67](https://github.com/L-K-M/osmium-ui/pull/67) | Move between menu bar titles with the arrow keys |
| [#68](https://github.com/L-K-M/osmium-ui/pull/68) | Keep keyboard focus in lists when rows update |
| [#69](https://github.com/L-K-M/osmium-ui/pull/69) | Keep the keyboard on dimmed controls |
| [#70](https://github.com/L-K-M/osmium-ui/pull/70) | Add utility windows with a crosshatched drag region |
| [#71](https://github.com/L-K-M/osmium-ui/pull/71) | Add a Window menu of open windows |
| [#72](https://github.com/L-K-M/osmium-ui/pull/72) | Add text view focus ring and right-to-left highlights |
| [#73](https://github.com/L-K-M/osmium-ui/pull/73) | Let list views reveal rows and open the row menu by key |
| [#74](https://github.com/L-K-M/osmium-ui/pull/74) | Add small status icons drawn from the guidelines |
| [#75](https://github.com/L-K-M/osmium-ui/pull/75) | Fix Appearance font labels and titlebar double-click |
| [#76](https://github.com/L-K-M/osmium-ui/pull/76) | Make the demo work on a phone |
| [#77](https://github.com/L-K-M/osmium-ui/pull/77) | Add an icon view |
| [#78](https://github.com/L-K-M/osmium-ui/pull/78) | Give the README a quick start and contents |
| [#79](https://github.com/L-K-M/osmium-ui/pull/79) | Use system colours under forced colors |
| [#80](https://github.com/L-K-M/osmium-ui/pull/80) | Name checked menu items and expose isMenuOpen |
| [#81](https://github.com/L-K-M/osmium-ui/pull/81) | Make the sorted header's focus ring readable |
| [#82](https://github.com/L-K-M/osmium-ui/pull/82) | Refresh docs pictures and add their generator |
| [#83](https://github.com/L-K-M/osmium-ui/pull/83) | Keep menu bar focus when setMenus replaces titles |
| [#84](https://github.com/L-K-M/osmium-ui/pull/84) | Describe the control when a balloon is attached to its label |
| [#85](https://github.com/L-K-M/osmium-ui/pull/85) | Add a control gallery page |
| [#86](https://github.com/L-K-M/osmium-ui/pull/86) | Add a complete Notes example program |
| [#87](https://github.com/L-K-M/osmium-ui/pull/87) | Give the style sheet import a type |
| [#89](https://github.com/L-K-M/osmium-ui/pull/89) | Run in WebKit before Safari 15.4 |
| [#90](https://github.com/L-K-M/osmium-ui/pull/90) | Make the README's Swift example compile |
| [#91](https://github.com/L-K-M/osmium-ui/pull/91) | Keep the demo app's version with the package's |
| [#92](https://github.com/L-K-M/osmium-ui/pull/92) | Keep list views working without inline styles |
| [#93](https://github.com/L-K-M/osmium-ui/pull/93) | Export centerText teardown |
| [#94](https://github.com/L-K-M/osmium-ui/pull/94) | Keep the user's frame when zoom restores it |

### Checks when combining drafts

- **Pictures and controls.** Keep the radio buttons (#49), disclosure triangles (#51) and little arrows (#53) in the sprite registry. Include all three in the source credits, the appearance tests and the public exports. Preserve the dimmed slider ticks from #40. A tree row (#47) owns its own expansion state. A separate disclosure button can show or hide any region. Check both with the keyboard.
- **Popup lifetime.** #41 keeps the selected item visible through a resize. #44 closes the menu when its button disappears or becomes disabled. Test the two changes together by opening a tall menu, pressing an item, closing from code, reopening, releasing the old press and then choosing by keyboard. Only the new selection should be reported.
- **Dialog ownership.** In #50, test a popup inside a modal dialog and an alert over that dialog. The first Escape should dismiss the popup by itself. Cancel should return focus to the opener. Check Tab and Shift-Tab with an unavailable section, a pair of named radios and a hidden control between two buttons. A control that handles Escape itself should get it first.
- **Startup order.** Test #52 on pages that allow inline style sheets and pages that disallow them. Set the accent before installation and compare the rendered controls with setting it afterwards. Temporarily refuse a font, retry, then change the accent. Check that only one set of fonts remains, custom sprites keep their fixed colours and the other sprites follow the new accent.
- **Press and hold.** Check #53 beside #49 in the Controls window. Disable the arrows from the step callback on the first press, then on the first repeat. Release outside, enable the arrows again and leave them untouched. The count must remain unchanged until a new press.
- **Nested menus.** Combine the panel navigation in #56 with viewport placement in #41 and key handling in #45. Use a light accent from #55 and check the submenu arrow against its highlighted row. Select the last item of a tall child menu, shrink the window and verify that the choice remains reachable. Test nested commands with a Latin and a non-Latin keyboard layout.
- **Menu bar width and focus.** Test #60 with #62 and #67. With six titles at 256 pixels, click both ends of each word. At 172 pixels use Left to wrap from File to Help and check that the focused title is fully visible. Widen the bar with a menu open and check that the panel follows its title. Disconnect the resize observer when the bar is destroyed. Mount a fresh bar and check that it receives a shortcut just once.
- **Window titles and buttons.** Combine #58 and #63 in a narrow window with a long title. Drag the first and last letter, then tap the neighbouring buttons. Check the button targets as well as the visible artwork. Resize by keyboard and verify the minimum size and the messages sent to the native host.
- **Closing a document.** Exercise the close box, Escape and the native Close command in #65 with unsaved changes. Trigger two different ways of closing while an answer is pending. Only one prompt should appear. Cancel must leave the document open and accepting should close it once. Destroy the host before the answer arrives and make sure a stale answer cannot close a new document. Verify that folding and unfolding a window still reach the native host.
- **Two lists from separate bundles.** Keep both imports in `listview.ts` when joining #42 and #66. `commandModifier` handles selection and `runtime` allocates a distinct number for each list. With #92 included, mount a list from each bundle on both ordinary pages and pages with `style-src 'self'`. Use different column widths and row heights. Confirm each grid’s `aria-activedescendant` resolves inside that grid, then remove the first list and repeat the check on the second.
- **Shared startup.** Use #52 and #66 together with two separately loaded copies of the library. Share one install attempt and a single set of fonts. Force one font load to fail, then retry from the other copy. Check accent changes and fixed sprites under a policy that refuses embedded style sheets. Distinguish this fallback from removing an installed sheet. Test setups that replace the document or its fonts must give the new page its own state.
- **List keys and focus.** Combine #68 with #38, #42 and #47. Keep a button focused while the rows change, then remove its row. Check that focus returns to the list when the button goes away, and that pressing Return on a button cannot open a different selected row. Type a name including a space into both the list and an embedded text field. In a windowed tree, refresh a selected row with a checkbox, then scroll or remove it and check the focus and selection together.
- **Dimming and cleanup.** When combining #69 with #50 and #54, preserve the shared dialog key handler. Keep the guard for a disabled button in the delayed action as well as on the initial press. Remove the repeat listener with the pointer and click listeners. Check a focused button and a popup before and after Tab moves focus.
- **Row menus.** Test #73 with multiple selection from #42 and focus retention from #68. Revealing a row must leave selection and selection notifications unchanged. A keyboard menu should target the same group of rows as a pointer menu. Check a real right-click immediately after the keyboard request as well as any extra event sent for the menu key.
- **Text selections.** In #72 select part of a Hebrew or Arabic line that contains a Latin word, and part of a Latin line that contains Hebrew. Move focus to a button, then deactivate the window. Both the filled selection and its outline should leave unselected letters alone, even when one logical selection covers two separate pieces of the line. Try a selection starting at a newline, with and without a blank line below.
- **Title bars and document content.** Try #75 with the enlarged button targets in #63 and the narrow desktop in #76. Double-click a word in the editor and confirm it stays selected in the open window. Double-click the title to fold it, then disable that option and check that the collapse box still works. Check the far edge of the widest window after a touch scroll and after rotating the screen.
- **Icon view.** With #77, reorder the tiles under keyboard focus and press Return. Filter out the focused tile and use an arrow key. Focus should remain in the grid when it started there. Updating the grid while typing in a different field must leave that field focused. Compare the menu key and immediate right-click with the list behaviour in #73. Try icons and #74 status symbols on a page where external styles load and embedded style sheets are blocked, as in #52.
- **System colours.** Exercise #79 with #49, #69 and #77. Select a tile and compare its label to a selected list row in the same theme. Use the system Highlight and HighlightText pair on the selected tile’s text. Disable a focused button and popup. Before focus leaves, their labels and the popup arrow should already use the same GrayText as the disabled controls. Check the radio label against a disabled checkbox. Repeat with both light and dark forced colours and verify the ordinary desktop has kept its original drawing.
- **Menu names.** Test #80 with nested menus from #56, keyboard focus from #67 and popup teardown from #44. Open a submenu containing two checkable items, one checked. Each accessible name should contain the title just once. Keep the shortcut on the parent item. Left Arrow inside the submenu should leave the main panel open. Escape should close the menu. Verify that showing an alert or removing a popup’s owner clears the open-menu state.
- **Menus and multiple bundles.** Load the library twice as separate scripts on one page. Open a context menu from one, select a command with Down and open an alert from the other. Both copies should report the menu closed as soon as the alert opens. Pressing Return should only answer the alert. Swap the roles of the scripts and try the same steps with a popup and a menu bar. A different document needs its own state.
- **Column headings.** Test #81 with #40 and #79. Focus an unsorted heading using the keyboard, then sort by it. Check that the ring is visible against the new background. Disable the window and activate it again. The ring should disappear and return. Repeat with system colours and ensure the ring follows the selected text colour.
- **Checkbox descriptions.** Combine #43 and #84. Attach help to a label wrapped around a checkbox, then repeat with a separate label linked by `for`. With keyboard navigation active, focus the input and dismiss its balloon with Escape. Hover over the input and the title. Change the checkbox and verify that its explanation updates once. Remove the label and check that only the help description disappears. Exercise a control with its own help and make sure it takes precedence.
- **Control gallery and Notes.** Check #85 and #86 in their own pages and together with the menu, alert and list changes. Select code and copy it, then copy a field value. Sort by the second heading and compare the order with what the screen reader announces. At 320 pixels, read a long note with the keyboard and on a touch screen. Cancel deletion with Return and check that a draft in the input survives. Confirm a deletion and verify the count and selection. Keep each example’s narrow layout scoped to its own page.
- **Older web views.** Test the shipped bundle in the oldest supported native host. Check startup with a named accent, a text view and a list view. Set the list to multiple selection, request C, A and C twice, then reorder the rows. A should stay the lead, and the callback should run once. Check the selection change in #42 together with list setup and reordering in #89. Removing a method only after the list mounts misses failures during startup.
- **Floating window movement.** With #94 in the tree, try the helpers together with the keyboard zoom of #63 and the minimum size of #58. Zoom, move the window by hand and zoom again: the manual frame becomes the frame to restore. Shrink the viewport between the two presses and confirm the title bar stays reachable. Drag to the left edge and grow the window smaller. On a touch screen, check that a drag on the title bar does not scroll the page.
- **Reusing a placard.** Keep both the icon view and placard rows when combining the README changes in #77 and #93. Center a label, stop centering and immediately reuse it with a different alignment. Check the label after the next frame, both at startup and after the fonts have loaded. Start centering it again and verify the new settings survive a resize.

### Lists and scrolling

The December drafts add header scrolling and reliable track paging (#38), optional multiple selection (#42) and folder rows (#47). Keep both public types, `ListViewSelection` and `DisclosureState`, when combining the exports. Test a tree with a checkbox before the primary column, using Space on folders and leaves. Check that Shift selection, pointer selection and navigation through a collapsed parent still agree on the lead row.

#### Keyboard and pointer access

- Let a keyboard user reach a column beyond the right edge. Keep Left and Right for tree navigation when those keys open folders or move between levels. Test an ordinary list, a tree and a row containing editable controls.
- When dragging a selection above or below the view, scroll by a row at a time and extend the selection. Stop on release, cancellation and destruction. Verify on a long list with windowed rendering.
- CSS `zoom` on an ancestor can make a pointer select the wrong row. Compare row and thumb positions at 100% and 150% CSS zoom, including scrollbar dragging and column resizing. Pointer positions and element rectangles are measured in viewport coordinates. Row heights and offsets are measured in layout coordinates. Apply a consistent conversion or document the constraint. Check browser page zoom separately.

#### Organizing rows and columns

- Allow hiding and reordering columns while retaining stable column IDs, sort state, widths and accessible reading order. Check how `columnWidths` should behave when some columns are hidden.
- Consider editing the primary label in place. Specify how blur, Enter and Escape work. Test movement between an edit field, a row control and the grid when the visible rows change.
- Moving selected rows requires a drag threshold, a drop indicator, keyboard move commands and Escape to cancel. Preserve the whole selection. Decide separately whether a selection rectangle is useful when the user starts on empty space.
- Check the pressed appearance of headers and the sort-direction button against original measurements before changing the artwork. Document any estimates for new controls.

#### Measuring large lists

- With a press held, scroll a windowed list through several thousand rows. Count live elements before and after release. A press currently keeps rows that scrolled out of view. Retain the captured row and focus without keeping every row visited.
- Compare `mountList` and `mountListView` with repeated updates and a focused row. The simpler list rebuilds the rows. Document its intended size or add a keyed update path if measurements justify the complexity.
- The windowed list held 60 frames per second with 5,000 rows in the review. Profile slower devices before changing `renderRows` to skip work when the visible range stays the same. For the text view, measure a long inactive selection with many separate highlight bands before optimizing its hidden text mirror.

#### Pages that restrict styles

- Combine #52, #77 and #92 with `style-src 'self'`. Test a page with an unconditional external stylesheet followed by a second stylesheet for widths of 800 pixels and up. Mount two lists at 1,024 pixels, narrow to 640 pixels, then destroy the first list. Both lists must retain their row height, column widths and icons through the resize. Removing one list must leave the other intact. Repeat with an expanded tree and a large windowed list. Check scrolling and updates on ordinary pages as well.

### Controls

#### States and keyboard feedback

- Measure disabled bevel buttons in both the raised and selected states. Figure 2-11 of the Mac OS 8 Human Interface Guidelines is a starting point. Record which pixels were measured and which were inferred. Compare selected, pressed, disabled and inactive states on standard and odd widths.
- Measure how tabs looked while held, disabled or in a background window. Test switching tabs with arrows after a pointer press and after returning to the window. In a separate check, remove the tab control during a press and mount it again on the same elements. The next click should report one selection.
- Hold Space on a checkbox and a radio button, move focus, then release. Check the pressed picture, selection and cancellation. Keep the native input responsible for keyboard activation and screen reader state. Verify that pointer activation still fires once.
- Check how a disabled popup and its label are presented together. Today the button needs the disabled property and the separate title needs a class. Consider one operation that handles both, following the existing input helper. Preserve any classes the caller supplied and leave the label readable in inactive windows.

#### Sizes and artwork

- Verify whether Mac OS 8 used smaller checkboxes or radio buttons with Geneva 10. The guideline examples show 12 × 12 controls. Look for an original example with a smaller control before choosing a different bitmap. A smaller label alone does not establish that the artwork changed.
- Compare the current 125-pixel horizontal slider with a vertical slider and labelled ticks in an original application. Document the keyboard direction, range, thumb position and dimmed labels before extending the API. Keep the existing 100-step version working with its current markup.
- Investigate popup items with a colour sample or an icon. Compare margins and alignment with the Appearance control panel. A selected item should show the same artwork in the closed control. Keep the label available to assistive technology and test both a narrow field and a tall menu.

#### Removing and reusing controls

- Check what remains after destroying and remounting a plain list on rows provided by the caller. Compare IDs, roles, row classes and heights with their original values. Either restore them or state what belongs to the caller. Document the existing exception for chasing arrows, which retain their class, role and label.
- Measure a text area mounted while its panel is hidden. It starts with a fallback line height of 16 pixels. On first display, check cursor, selection and scrolling against a text area mounted after display. Treat the native caret offset and the end of the browser selection as separate rendering questions.

#### Progress and button labels

- Verify a determinate progress fill at 0, 1, 50, 99 and 100 percent in a browser without CSS `round()`. Check that the percentage, the meter's announced value and the visible end of the fill agree. Compare an odd-width and an even-width well before changing the fallback.
- Give an alert button an explicit `data-width` shorter than the title in a translation. Check the text against the button edge and the neighbouring control. The padding clamp cannot make an overlong title fit. Decide whether to expand that button or ask the caller for a larger width and document the rule.
- Compare a clipped double-width stripe layer moved with a transform to the current indeterminate progress animation. Keep the four-pixel steps and timing. Measure style calculations, compositing cost and idle work after the control is removed.
- Compare the small CSS triangle in tree rows (#47) with the 10 × 10 sprite used by the separate control (#51). Look for a reference showing the two contexts together before unifying them. Check inactive, selected and expanded states at whole-pixel positions. Preserve the row’s keyboard behaviour and hit area.

### Menus and dialogs

- Open a menu bar menu and a context menu while font loading is delayed. Check the rightmost item, submenu indicator and shortcut before and after the bitmap font arrives. If the width changes, position the affected panels again without losing the highlighted item or closing the menu.
- Test whether a long list of popup choices needs the original Macintosh scroll arrows. Compare the current browser scrollbar with reference footage when the pointer stays against the top or bottom edge. Include a disabled row, a separator and the selected item at the end. Keep keyboard navigation and manual scrolling available.
- Compare a small colour sample in a popup with a check mark in a context menu. Verify alignment with narrow titles, long titles and a disabled choice. Record the source of the art, especially for the disabled state where reference captures are missing.
- Open an alert over a parent that is hidden, detached, or has an empty bounding rectangle. Check the placement against a screen-centred alert with and without a visible menu bar. Include a hidden menu bar before a visible one. Choose the visible bar when reserving space.
- Call the alert API from JavaScript with a missing message. Decide whether to reject the input or treat it as an empty message. Do not show the literal word “undefined”. When there is an explanation, preserve the accessible name added in #48.
- Investigate a popup left open by a click. Press a choice, drag outside, release, then move back over the choice without pressing. Check for a lingering highlight or a second selection. Repeat across adjacent menu titles and on a context menu. Compare keyboard and pointer behaviour after dismissal.
- Explore updating an open menu after an asynchronous operation changes the enabled items. Preserve the highlight and scroll position when the current item still exists. Keep the documented close behaviour of `setMenus` and `setItems`. When replacing the menu bar during a shortcut flash, check the old timer and make sure a later shortcut fires once.
- Check long movable alert titles for drawing outside the frame. Keep measured spacing for titles that fit. Revisit the focus ring on the buttons with full keyboard navigation enabled. Check input validation when an untyped caller passes a missing options object.
- See whether the Save As example justifies a small reusable text prompt. It should return a string on acceptance and distinguish Cancel from accepting an empty string. Test focus restoration and the default button using the dialog from #50.
- Check the demo clock against the rightmost menu on narrow screens. Compare a more compact clock with hiding it when the page runs short of space. Consider an overflow menu alongside the current horizontal scrolling. Other possible additions include item icons, keyboard selection by typing a name, disabled titles and an optional sound on menu selection. Consult period references for any new appearance or feedback.
- The gallery in #85 and Notes in #86 adapt their own alerts. The library still uses a measured 374-pixel box. Try a 320-pixel viewport and a message long enough to push the buttons below the screen. Keep ordinary alerts at their measured size. For longer text, check that the message alone scrolls with a wheel, swipe or paging key, the default action stays visible and the document behind the alert stays still. A script that sets the scroll position directly can miss a blocked input event.

### Startup, appearance and windows

#### First paint

- Delay the library script by 1.5 seconds and record first paint, font readiness and the first stable title position. The frame can appear without its buttons, and the title moves when the bitmap fonts replace the fallback. Compare staging only the chrome with loading the fonts earlier. The text and controls must remain usable when the script or fonts fail. Check a screen reader before hiding any content.
- At 0db1144, initial installation took about 14–15 ms in local browser tests and about 66 ms in Chromium with sixfold CPU throttling. The eight generated font faces totalled 203,376 bytes. Repeat on slower hardware and in a real background tab. Record the time in font generation separately from the time waiting for the browser. Measure memory after opening and closing several pages in WebKit and Firefox.

#### Colour and legibility

- Compare selected text against dark custom highlight colours. Check the results against the named Macintosh highlight colours and document any deliberate differences. Include selected text fields, long text views and list rows. A readable foreground for menu highlights in #55 covers a different setting.
- Check how disabled items look next to selected items on light and dark accents. Measure the foreground and background actually painted in the browser, including a disabled submenu, and compare the dimmed state with a reference capture.

#### Window behaviour

- Verify Option-click on a collapse box with several windows open and a mixture of collapsed and expanded states. Compare restoring all windows with toggling each one. Check the double-click title-bar preference separately. Page 104 of the Mac OS 8 Human Interface Guidelines describes the starting behaviour.
- Look at the horizontal and vertical zoom boxes in figure 5-8. Specify which dimension is preserved when the user zooms and restores. Test a window resized by hand between those actions.
- Explore a modeless dialog using chapter 3 of the guidelines. Verify that other windows remain usable, focus can leave and return, and closing the dialog restores the right window. Record which commands belong to the dialog when the document behind it is active.
- Mount a second window on an element already carrying one. Check for duplicate title bars, duplicate listeners and changes to the first handle. Decide whether a second mount should fail early or reuse the first handle. A destroyed window should always be mountable again.
- Check Escape in a native select field in the hosted window. The first press while choosing an option should dismiss the choice without closing the document. Test again after the field loses focus and with a dialog open.
- Load two copies of the library and repeatedly register the same fixed sprite. Compare the number of style elements with a page that disallows inline style sheets. Consider replacing earlier definitions of that sprite while preserving the newest colour and keeping other sprites intact.
- Try a utility palette from #70 in a demo application. Check the hatch pattern against a Mac OS 8 capture if one becomes available. Verify the stacking order in the native host, especially when a dialog is in front of the document. Try the Window menu from #71 with the same palette and two documents, then close and rename them.
- Exercise the startup, highlight, window control, utility palette and menu changes in Safari 15.4. In the native Mac demo, verify keyboard resizing, folding and cancelling a close with unsaved changes. Try the title bar controls on a physical touch screen. Their targets are limited by the 22-pixel height of the measured title bar.
- Check the delegate and the page separately when closing a native window. A veto in windowShouldClose must prevent the page from receiving a close request. After approval, let the page cancel once and allow a retry. Test a page without the hook, a reload during the prompt and a failed script call. Verify that an unsaved document survives cancellation.
- Test Escape on a radio button from #49 and inside a region with contenteditable set to false. Compare each with a checkbox and a real text field. The current selector treats both as editing contexts. A control or a dialog that consumes the key must keep it.
- Compare native scrolling and the corners of the window using only the public underPageBackgroundColor property with the existing guarded drawsBackground setting. Check the earliest supported macOS and the current version. Look for a flash of backing paint on first load.
- The movement helpers in #94 were checked with mouse presses in three engines only. Try touch drags on a title bar and a grow box, a restored frame larger than the viewport (the position is clamped, the size is not reduced), and a window inside a positioned ancestor instead of the viewport.
- Try keyboard navigation with two document windows and a utility palette. Check how the new title bar stops in #63 change the path through existing applications and record the smallest usable size after #58.

### Keyboard, reading order and larger text

- Check #83 with #62 and #67. Open File with Down, use Right to open Edit, then call `setMenus` with a replacement bar. The current position should still have focus and be the only tab stop. Try a shorter menu bar and an empty one. If the user has already moved to an editor, leave focus there. Check the same behaviour in a narrow window with a submenu open. Destroy the bar, then confirm that `setMenus` still rejects attempts to use it.
- Collapse a document containing a focused field. In the demo, expanding the window asks the content to take focus again. Decide whether the library should remember the specific field for applications that do their own window management. Cover removed fields and a user who has already switched windows.
- Compare a window title exposed as plain text with an explicitly named document region. Test how a screen reader announces the active and inactive documents and whether it can still find the modal dialog. Check whether a sort button inside a column header repeats its name and whether an empty single-column list announces its status.
- Check a tab list that declares a vertical orientation. Try Up and Down, then Home and End. The demo’s vertical row of bevel buttons and the library’s tab control currently use separate handlers.
- With Firefox’s minimum font size set to 14 pixels, inspect the About window and the lines of sample text in Controls. Compare this with full page zoom at 200 percent. Explore an optional layout for larger text that gives each line enough room. Keep the measured default sizes available.
- On a touch screen, try the closest pair of buttons, a slider and its neighbouring checkbox. Increasing invisible hit areas can make them overlap. Measure wrong activations and the actual space between targets before choosing a layout with more space.
- Test Arabic text in an unusually long help balloon. Look for broken joins when the width forces a word to split. Mirroring the title bar, menu order and list icons is a separate decision from supporting bidirectional document text. Look for reference captures of a localized Mac before moving these parts.
- At a width of 320 CSS pixels, measure how much of the 374-pixel alert and its default button remains reachable. Try a translated message with all three buttons and repeat at 200 percent zoom. Keep the original layout where it fits. For narrow screens, compare a wrapped message and a second row of actions with a scrollable dialog. Test keyboard focus, Escape and touch dismissal after rotating the screen.

### Needs observed in applications

- In Lantenna, compare the host grid with #77. Check names that occupy two lines, stale and newly discovered devices, addresses, filtering, large scans and keyboard menus. In Finsical, measure how often an overview or scan update replaces unchanged rows. Try retaining the rows by key in the simpler list control.
- Try sizing a popup to the widest choice after its font is ready. Use Finsical’s hour choices, then change the items. A manually specified width should stay stable.
- When a checkbox is wrapped by a label, ensure its disabled state and the description supplied by Balloon Help reach the keyboard control and the screen reader together. Check the description again when Balloon Help is removed.
- Test Control-click on platforms that do and do not send a context menu event. Check the combination with multiple selection in #42. Keep one action per click. Review non-character shortcuts such as Command-Delete separately.
- For Lantenna’s notes panel, try embedding a text view without the window’s bottom strip. For selectable values in Get Info, compare the active highlight with the appearance after the window loses focus. Check whether the panel’s menu bar needs a treatment without rounded screen corners.
- Try attaching Balloon Help to a column heading and its sort button without querying the generated markup. Check the keyboard focus ring on an unselected grid that meets the edge of its container.
- In Finsical, try the rename and download dialogs with #50. Check whether progress updates and an editable field can share the existing focus and dismissal behaviour. Compare content-sized document windows and the library scrollbar with the native scrolling currently used for window contents.
- Check how a selected bevel button and a selected tab look and behave when disabled. Compare a focused control and a disabled one at startup. Keep the keyboard on a usable tab if the current tab becomes unavailable. Test the description and any shortcut as well as pointer clicks.
- Find a period screenshot or a guideline for the sort direction marker inside a sorted column heading. Compare it with the separate sort button in the Finder. Record where the marker belongs before changing the library.
- Try Finsical’s settings with a single line of explanatory text under a group of controls. Check where longer captions wrap and whether the text is announced twice. Compare a reusable caption with the existing app-specific layout.
- Check whether closing an application window through its handle can use the same path as the close box in #65. Try an unsaved document with a pending close prompt, then close the native host. A second request must leave the first decision intact.

### Demo follow-up

- Open the desktop at 390 × 844, rotate to 844 × 390, then reload in landscape. The starting arrangement in #76 depends on width at page load. Compare which desktop icons can be reached, how much scrolling it takes and where the front window appears. Test a pinch gesture, long press and tap on hardware. Check the standalone window pages separately.
- In Appearance, the Smart Scrolling checkbox changes its own state. Either show what it would do to the scroll boxes and arrows or make clear which settings only illustrate control states. Verify the original appearance before redrawing the arrows.
- In Foolscap, make the route from Read Me to an editable document clear. Check what File → Open offers while an untitled document is already open and after it closes.
- Check that a fresh demo screenshot shows the current About text, font choices and selection. Give the exact actions needed to reproduce the desktop pattern and the selected Finder row. Verify the displayed native demo version alongside the package version on release.
- Try Highlight Color → Other in Safari and Firefox. Check whether a delayed action still opens the native colour chooser after the menu closes. Preserve the selected colour on cancellation.
- Check the single-window pages at 390 pixels. The viewport tag lets the page use the device width, but a pane inside a window can still clip its controls. Include a physical phone and check rotation.
- When revising the demo instructions, cover how to build and serve the gallery and Notes, which entry points make up the desktop and how to renew the documentation images with a fixed clock. Try the Notes example from a subfolder of a separate project with the library installed at its root.
- Before adding a startup sound, a Control Strip or a date on clicking the clock, look for references that show how the original desktop behaved. Any sound should follow a user gesture.
- Try a native app icon drawn from the existing window artwork. Check it at small sizes in the Dock as well as the larger preview sizes. Keep the generated icon out of the library tarball.

### Packaging and releases

- Test a packed copy of the library in a fresh project. Compile `import "osmium-ui/osmium.css"` in bundler and Node16 mode with side-effect imports checked. Compare the resulting CSS byte for byte with a direct import. Keep the declaration from #87 in the package alongside the CSS. Check the Notes example both at the project root and in a subdirectory. Confirm the tarball includes the source, declaration, Swift files, README and notices, and leaves out tests and demo builds.
- Before the next release, compare the package version, the native demo’s displayed version, the installation example and the tags on the remote. At the time of review the package said 0.3.1 and the newest version tag was v0.3.0. Check whether that gap was intentional before tagging anything. The install example in #78 pins a commit. Check the Swift package dependency in the same way. Verify the advertised download is actually available before pointing people at it.
- Test release failures using an isolated local remote and a cold, offline npm cache. With #91 the dependency check left four files modified, which blocks the next attempt at the clean-tree check. Make it possible to retry without losing unrelated work. One option is to verify the four edits in a temporary checkout and apply them only after the checks pass. Cover failure, retry and success. Check that the package manifest, lockfile, README and demo plist agree and that no tag was created by the failed attempt.
- Read the notices together after combining #49, #51, #53 and #74. The combined NOTICE names seven sprite files. The README’s License section omits the radio, disclosure and stepper files. The contributor instructions also omit the status icons. Confirm how the project wants to describe each group before aligning the documents. Consider having the instructions point to NOTICE so future additions have one fewer list to update.
- Test keyboard focus in a native web view without `:focus-visible`. Check Tab, Shift-Tab and the first mouse press after keyboard navigation. Keep the focus ring visible for keyboard users and preserve the appearance on systems that support the selector.
- Test the README examples against an installed package. Check TypeScript with and without Node types, use the CSS side-effect import, and try both esbuild and Vite. Separate the webpack instructions for ts-loader. Compile the complete Swift example from #90 in Swift 5 and 6 against an imported OsmiumUI module with a macOS 12 deployment target.
- Review what people get from a Git install. The README refers to the changelog, which the tarball leaves out. Decide whether to include it or link to the online file. If adding precompiled JavaScript or another export, check file URLs, bundlers and the two existing programs that compile the source. Keep any package contents test separate from the normal compile.
- Measure the cost of importing a single control as well as the entire kit. In the original 0db1144 build, a minified push button bundle used about 14 KB gzipped and the whole library about 44 KB. Recheck after adding sprites. Include font creation, style insertion and startup time on slower hardware before splitting the bundle. Preserve classic scripts on local pages.
- Review which project files belong in version control. Check the tracked .idea files before removing anything and consider ignoring generated SwiftPM and index data.

### Putting the controls together

- In a document window, make a change, open the File menu, undo the change and open the menu again. Save should follow the document’s state even when a keyboard command changes it. Try closing with unsaved changes, cancelling, then saving. Keep a menu or button available for each command that a browser can reserve for itself, including closing the tab.
- In Preferences, choose a value with the keyboard, then with the pointer. Update the dependent controls and their labels from the popup’s change callback. Both paths should leave the same controls enabled. Check that Escape from a one-line field still cancels the dialog.
- In a list of 4,096 records, scroll to a distant match, reverse the sort, open its menu, filter down to that record and clear the filter. Verify the menu acts on the record under the pointer. Only the visible rows and a small buffer may have elements. Track the record by its key. Measure time through the next paint as well as the time spent updating the rows.
- With keyboard control of the zoom box in #63 and the movement helpers in #94, zoom, fold the window, press Space and unfold it. Zoom should leave the folded window alone. #94 restores the size after a smaller viewport and keeps the title bar within reach, also after dragging to the left edge and growing the window smaller. Repeat on a touch screen, and with a restored frame larger than the viewport.

### Application recipes and teardown

- A page that floats several windows still writes activation, z-order, windowshading and the blurring of inactive windows by hand; #94 covers dragging, growing and zooming only. Consider a shared browser-side window manager, or smaller helpers, after deciding how it should behave beside single-window pages and natively hosted windows.
- Document that a browser tab cannot be relied on for common key equivalents: Chromium and Safari reserve combinations such as Command-N, Command-T, Command-W and often Command-S. Say so in the menu bar guidance, next to the shortcuts a menu shows, and keep a menu or button for every command.
- Show the expected pattern for dimming a label beside a disabled pop-up or field. Static text belongs to the application, so it stays black unless the application dims it, and a form can otherwise look half enabled. Check against a reference capture whether the original dimmed such labels.
- Add a short checklist for large lists: immutable rows, when to call `refresh`, how windowed rendering limits live elements, controls inside cells, and avoiding layout work between updates. A prototype with 4,096 rows spent about 1 ms on a synchronous update and 2 ms on reversing the order, without paint time; measure through the next paint before making claims.
- After the menu bar and tab teardown in #62 and #54, audit the remaining utilities for leaks: `pushButton`, `trackPress`, `trackHighlight`, scrollbar users and application-owned resize observers. #93 added the teardown for `centerText`. A page that mounts and destroys the same control repeatedly should leave no listeners behind.
- Decide whether new public APIs such as `attachWindowMovement` in #94 get an entry in `CHANGELOG.md`; the December drafts left the file untouched.
