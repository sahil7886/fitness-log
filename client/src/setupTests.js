// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// Jest 27's jsdom does not expose the web encoding APIs used by React Router 7.
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
