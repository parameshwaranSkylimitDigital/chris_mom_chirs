# CRIS MOM CRIS App -- UX and Layout Review

**Review basis:** Four screenshots supplied in this conversation: the My
Child screen in light and dark themes, and the Daily Board screen in two
light-theme layouts.

**Review scope:** This review focuses on the arrangement and
presentation of the existing interface. It does not recommend removing
existing game details or changing the game concept. Existing features
and information should remain unless the product owner explicitly
decides otherwise.

------------------------------------------------------------------------

## 1. Overall assessment

The app already has a clear Christmas-office-game identity. The festive
border, seasonal decorations, red and green action colors, rounded
cards, and themed labels make the product recognizable.

The main opportunity is not to add more features. It is to make the
existing content feel more deliberately arranged, balanced, readable,
and consistent.

### What is already working

-   The Christmas theme is clear and consistent.
-   The main navigation is easy to spot.
-   The active tab is highlighted.
-   Important game information, such as the codename, reveal countdown,
    credits, task count, and task status, is already present.
-   The My Child screen separates sending a task from dropping a secret
    clue.
-   The Daily Board separates the credit area, daily progress, date
    controls, filters, and task cards.
-   The interface uses a consistent rounded-card visual language.

### Main layout issues

1.  The content is narrow relative to the available desktop screen,
    leaving large unused areas around the central column.
2.  Some cards have inconsistent visual weight and spacing.
3.  The header contains several pieces of information that compete for
    attention.
4.  The My Child forms feel compressed vertically, while some other
    areas have more space than they need.
5.  The Daily Board could use a clearer alignment system so the sections
    feel like one page rather than separate blocks.
6.  Dark mode has contrast and consistency problems, especially in the
    header and My Child task area.
7.  The festive decorations are attractive, but they should remain
    background decoration and not compete with the actual interface.

------------------------------------------------------------------------

## 2. My Child screen -- layout review

The My Child screen includes: - Account and office information - Screen
codename and Elf Credits - Reveal countdown and event dates - Main
navigation - Secret child codename - Daily task count - Random Idea
action - Send a Fun Task form - Secret Clues form

### Keep as they are

Keep all of the above information and functionality. The task password,
task limit, clue limit, random idea action, and separate clue action are
part of the existing experience. The review is about arranging them more
effectively, not removing them.

### Recommended layout changes

#### A. Header

-   Keep the account identity, office, codename, credits, event dates,
    countdown, and Sign Out control.
-   Arrange the information into a clear hierarchy:
    -   First line: account identity and Sign Out.
    -   Second line: codename and Elf Credits.
    -   Third line: office event dates and reveal countdown.
-   Keep the four navigation tabs together in one consistent row beneath
    the account information.
-   Use consistent button heights, horizontal padding, and gaps between
    tabs.
-   Make sure the header does not become excessively tall.

The goal is to make the header easier to scan without deleting any
details.

#### B. Secret child information

-   Keep the festive icon, "Your Secret Child" label, codename, and
    daily task count.
-   Align the codename and task count on a shared horizontal line where
    screen width allows.
-   Give the codename enough visual emphasis to be found quickly.
-   Keep the task count visually distinct, but avoid making it larger or
    brighter than the main identity.
-   Maintain consistent left and right padding inside the card.

#### C. Send a Fun Task section

-   Keep the section title, daily limit, Random Idea button, task input,
    password input, and Send Task button.
-   Align the Random Idea button with the section title rather than
    letting it feel detached.
-   Keep the task input full width.
-   Put the password field and Send Task button on the same row on wider
    screens.
-   On narrow screens, stack the password field and button so neither
    becomes cramped.
-   Use equal input heights and consistent corner radii.
-   Keep enough vertical spacing between the title, task field, and
    password/action row.

The current structure is understandable. It mainly needs cleaner
alignment and more consistent spacing.

#### D. Secret Clues section

-   Keep the title, clue count, clue input, password input, and Drop
    Clue button.
-   Use the same card padding and input styling as the Send a Fun Task
    section.
-   Align the clue count with the section title.
-   Keep the clue input full width.
-   Put the password input and Drop Clue button on one row on wider
    screens; stack them on mobile.
-   Keep the two action cards visually related, while retaining their
    separate purposes.

#### E. Spacing between cards

-   Use a consistent vertical gap between the header, Secret Child card,
    and Secret Clues card.
-   Avoid making the two action cards touch or feel crowded.
-   Keep the card widths aligned so their left and right edges line up.
-   Avoid excess empty space inside cards after their controls.

------------------------------------------------------------------------

## 3. Daily Board screen -- layout review

The Daily Board screenshot contains: - Account header and navigation -
Elf Credits and Use 1 Credit action - Daily Task Badges - Date
navigation - All, Pending, and Done filters - Task card with recipient,
office, Secret Mom label, task text, status, and reactions

### Keep as they are

Keep the existing credits, credit explanation, daily badges, player
names, progress counts, date controls, filters, task details, status,
and reactions. These details are already part of the product experience.

### Recommended layout changes

#### A. Header consistency

-   Reuse the same header layout and spacing as the My Child screen.
-   Keep the same position and dimensions for the navigation tabs.
-   Ensure the active Daily Board tab is visually obvious.
-   Avoid changing the header width between pages unless the responsive
    layout requires it.

A consistent header makes the app feel like one product rather than
separate screens.

#### B. Elf Credits card

-   Keep the credit count, explanatory text, five credit indicators, and
    Use 1 Credit button.
-   Align the text and credit indicators on the left.
-   Keep the action button aligned vertically on the right.
-   Make the card height compact but not cramped.
-   Use the same internal padding as other main cards.

#### C. Daily Task Badges card

-   Keep the heading, collapse control, player labels, and completion
    counts.
-   Align the heading and collapse control on one line.
-   Arrange the player badges in a consistent row with equal spacing.
-   Keep each player's name and count visually grouped.
-   Allow the badges to wrap cleanly on smaller screens rather than
    overflow.
-   Make the expanded and collapsed states feel intentional and
    consistent.

#### D. Date navigation and filters

-   Keep the previous-date button, selected date, next-date button, and
    All/Pending/Done filters.
-   Place the date controls on the left and filters on the right on wide
    screens.
-   Vertically center both groups so they form one clean toolbar.
-   On smaller screens, allow the controls to wrap into two rows without
    overlapping.
-   Keep button heights, corner radii, and spacing consistent.

#### E. Task card

-   Keep the recipient, office, Secret Mom label, task text,
    Pending/Done status, and reaction buttons.
-   Use a clear top row:
    -   Recipient and related labels on the left.
    -   Task status on the right.
-   Place the task text below with enough breathing room.
-   Keep reaction buttons in a neat row beneath the task text.
-   Use consistent sizes and gaps for the reaction buttons.
-   Align task cards with the other content cards.
-   Ensure long task text wraps naturally and does not collide with
    labels or status.

The task card should be easy to scan. Its existing information does not
need to be removed.

------------------------------------------------------------------------

## 4. Light and dark theme review

### Light theme

The light theme is the clearer of the two themes in the supplied
screenshots. It has a warm background and readable cards.

Recommended refinements: - Keep the warm off-white page background. -
Keep cards white or very lightly tinted. - Use subtle borders and
shadows consistently. - Avoid using a different border treatment for
every card. - Keep red for the active navigation and primary actions,
and green for the relevant secondary action, as in the current design. -
Ensure muted text remains readable.

### Dark theme

The dark-theme screenshot has several readability issues: - Some header
text is too dark against the navy background. - The My Child form area
does not have enough contrast between the card, labels, and surrounding
background. - The white Secret Clues card looks disconnected from the
dark interface. - Some borders are too subtle to define card boundaries.

Recommended refinements: - Use a consistent dark page background and
dark card surfaces. - Use light text for headings and primary
information. - Use a softer, readable gray for secondary text. - Give
inputs a dark surface that is clearly distinct from the card, with
readable placeholder text and visible borders. - Keep primary buttons
visually prominent. - Use the same dark-surface treatment for both task
cards. - Keep the festive decorations visible but subdued. - Check every
text, border, badge, input, and button state for contrast.

The dark theme should feel like the same app in a different color
scheme, not a different layout.

------------------------------------------------------------------------

## 5. Responsive layout recommendations

The screenshots are desktop-sized. The layout should also be checked at
tablet and mobile widths.

### Desktop

-   Use a centered content column with a deliberate maximum width.
-   Avoid leaving the content too narrow when there is plenty of screen
    space.
-   Keep related content aligned to the same left and right edges.
-   Keep paired inputs and action buttons on one row where there is
    enough room.

### Tablet

-   Reduce outer margins gradually.
-   Preserve card padding and readable input widths.
-   Allow navigation and badge rows to wrap if needed.
-   Keep date controls and filters from colliding.

### Mobile

-   Use the full available width with comfortable side padding.
-   Stack paired input/action rows.
-   Allow navigation tabs to wrap or scroll in a deliberate way.
-   Stack the date controls and filters if necessary.
-   Make reaction buttons and other controls easy to tap.
-   Prevent long codenames, office names, task text, and labels from
    causing horizontal overflow.

------------------------------------------------------------------------

## 6. Visual consistency checklist

Apply the same design rules across My Child and Daily Board:

-   One consistent content width.
-   One consistent card radius.
-   One consistent card border style.
-   One consistent shadow strength.
-   One consistent card padding system.
-   Consistent vertical gaps between sections.
-   Consistent input heights.
-   Consistent button heights.
-   Consistent icon sizing.
-   Consistent heading sizes.
-   Consistent secondary-text color.
-   Consistent active-tab styling.
-   Consistent light/dark theme behavior.

The objective is not to make every card identical. It is to make the
interface feel like it follows one coherent design system.

------------------------------------------------------------------------

## 7. Priority order

### High priority

1.  Fix dark-theme text and input contrast.
2.  Align the header and navigation consistently across screens.
3.  Make the My Child cards and Daily Board cards share consistent
    widths and padding.
4.  Improve the alignment of form inputs and action buttons.
5.  Improve the Daily Board toolbar alignment between date controls and
    filters.

### Medium priority

1.  Refine spacing between cards and inside cards.
2.  Improve the alignment of the Daily Task Badges.
3.  Make task cards easier to scan through better positioning of their
    existing information.
4.  Check wrapping and stacking behavior at tablet and mobile widths.

### Low priority

1.  Fine-tune shadows and border colors.
2.  Adjust decorative elements so they remain subtle.
3.  Make small typography and icon-size refinements.

------------------------------------------------------------------------

## 8. What should not change as part of this layout pass

To avoid unnecessary scope expansion, do not remove or redesign the
underlying game mechanics as part of this review.

Keep: - My Child - For Me - Daily Board - Moments - Secret child
codename - Reveal countdown and event dates - Elf Credits - Daily task
limits - Random Idea - Send a Fun Task - Task password - Secret Clues -
Clue count and password - Daily Task Badges - Date navigation - All,
Pending, and Done filters - Task recipient and office labels - Secret
Mom label - Task status - Reaction buttons - Light and dark themes

This document recommends improving the arrangement, readability,
consistency, and responsive behavior of these existing elements. It is
not a request to add more features or remove useful details.

------------------------------------------------------------------------

## 9. Final recommendation

The app does not need a completely different visual identity. The
Christmas theme and the existing feature set are a good foundation.

The next design pass should concentrate on:

1.  A more balanced content width.
2.  A cleaner, consistent header.
3.  Better spacing and alignment inside the existing cards.
4.  More polished form layouts.
5.  A clearer Daily Board structure.
6.  A properly readable dark theme.
7.  Responsive behavior that preserves the same experience on smaller
    screens.

**The guiding principle: Keep the details and features that make CRIS
MOM CRIS what it is. Improve how they are presented. Do not add
complexity just for the sake of making the interface look more
elaborate.**
