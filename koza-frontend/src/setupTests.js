// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// jsdom has no IntersectionObserver; framer-motion's `whileInView` needs one.
class MockIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
}
window.IntersectionObserver = window.IntersectionObserver || MockIntersectionObserver;


// jsdom has no canvas and logs "not implemented" noise; behave like a browser without 2D support
// (the snowfall then simply draws nothing).
HTMLCanvasElement.prototype.getContext = () => null;
