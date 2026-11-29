# SERK public site design QA

The reference was the supplied 1872 × 991 Figma screenshot and the repository’s SERK Cursor Motion prototype. The homepage was compared at the same viewport with device scale factor 1. The responsive layout was inspected from 320 to 1872 pixels wide.

| Surface | Result |
| --- | --- |
| Typography | Inter display type and Poppins navigation and copy. The homepage headline retains its three-line composition at the reference width. |
| Spacing | The two-row navigation, inset photographs, oversized headline, and square buttons align with the reference. The homepage composition stacks on narrow screens. Product features and gallery imagery use wider editorial layouts on desktop. |
| Color | The dark shell, white actions, grayscale photographs, and neutral interior surfaces carry through the public routes. Text contrast was checked after live theme styles loaded. |
| Images | The hero uses the original team, construction, and healthcare photography from the Figma prototype. Its cube uses the prototype’s three-dimensional composition. |
| Content | The homepage uses the reference copy. The product catalog, company information, and gallery retain their published content. |

The first browser pass surfaced low-contrast hero text from legacy theme selectors and nav list markers. Both were corrected and recaptured. On mobile, the contact inputs were stacked to keep their labels and controls readable. Gallery testing surfaced a closed lightbox that remained focusable. The close state now hides the dialog and returns focus to the image trigger.

Browser checks exercised the desktop Products dropdown by keyboard, both homepage calls to action, the mobile menu and Escape handling, product and gallery grid/list views, gallery category filters and lightbox dismissal, an Insights article link, a product detail route, and the existing local contact confirmation. The browser reported no uncaught page errors during these flows.

The contact confirmation uses the existing browser-local lead storage. Live inquiry delivery falls outside this visual update.

final result: passed
