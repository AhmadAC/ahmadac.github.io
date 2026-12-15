// utils.js - Modular Facade re-exporting all sub-utilities

export {
    safeJsonParse,
    decodeUtf8B64,
    recursiveDecode,
    isHeaderAssignment,
    cleanQuizTitle
} from './text-utils.js?v=2.2';

export {
    normalizeSvgSuperscripts,
    createElementTileSVG,
    createBohrModelSVG,
    createLewisStructureSVG,
    expandDiagramShortcodesAndTags
} from './chemistry-svg.js?v=2.2';

export {
    renderMathToHtml,
    formatDisplayString,
    formatPlainTextString
} from './math-formatter.js?v=2.2';

export {
    generateQRCodeSVG,
    createSvgChart
} from './chart-svg.js?v=2.2';

export {
    applyFeatureToggles,
    initDevTools,
    triggerConfetti,
    showFloatingTextPopup,
    hideFloatingTextPopup
} from './ui-utils.js?v=2.2';