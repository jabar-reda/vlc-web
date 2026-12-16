export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Vendor prefixes are required here (range thumbs, user-select, appearance).
    'property-no-vendor-prefix': null,
    'value-no-vendor-prefix': null,
    // Existing class/id names mix kebab-case and camelCase (e.g. .seekRow, #playBtn).
    'selector-class-pattern': ['^[a-zA-Z][a-zA-Z0-9_-]*$'],
    'selector-id-pattern': ['^[a-zA-Z][a-zA-Z0-9_-]*$'],
    // Keep existing (max-width: ...) and legacy rgb()/rgba() notations.
    'media-feature-range-notation': null,
    'selector-not-notation': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
  },
};
