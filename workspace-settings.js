'use strict';
// UI colors are separate from Discord embed-profile colors.
const THEMES = Object.freeze({
  blue: {label: 'Ocean blue', accent: '#1769e8', tint: '#edf4ff'},
  violet: {label: 'Violet', accent: '#6d42df', tint: '#f1ecff'},
  green: {label: 'Forest', accent: '#08775a', tint: '#e5f6ee'},
  rose: {label: 'Rose', accent: '#b43567', tint: '#ffedf3'},
  orange: {label: 'Amber', accent: '#a4520b', tint: '#fff2e3'},
  cyan: {label: 'Teal', accent: '#08758a', tint: '#e6f7fa'},
  red: {label: 'Crimson', accent: '#ba3543', tint: '#ffedef'},
  graphite: {label: 'Graphite + white', accent: '#3e4b60', tint: '#eef1f5'},
});
const LANGUAGES = Object.freeze([
  {id: 'en', label: 'English'}, {id: 'ar', label: 'العربية · Arabic', rtl: true},
  {id: 'id', label: 'Bahasa Indonesia'}, {id: 'es', label: 'Español · Spanish'},
  {id: 'ms', label: 'Bahasa Melayu · Malay'}, {id: 'pt-BR', label: 'Português · Brazil'},
  {id: 'pl', label: 'Polski · Polish'}, {id: 'fr', label: 'Français · French'},
  {id: 'de', label: 'Deutsch · German'}, {id: 'ja', label: '日本語 · Japanese'},
  {id: 'ko', label: '한국어 · Korean'}, {id: 'tr', label: 'Türkçe · Turkish'},
]);
function normalize(value) {
  return {theme: Object.hasOwn(THEMES, value?.theme) ? value.theme : 'blue',
    language: LANGUAGES.some(item => item.id === value?.language) ? value.language : 'en',
    darkMode: value?.darkMode === true};
}
function valid(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(key => ['theme', 'language', 'darkMode'].includes(key)) &&
    (value.theme === undefined || typeof value.theme === 'string' && Object.hasOwn(THEMES, value.theme)) &&
    (value.language === undefined || LANGUAGES.some(item => item.id === value.language)) &&
    (value.darkMode === undefined || typeof value.darkMode === 'boolean');
}
module.exports = {THEMES, LANGUAGES, normalize, valid};

