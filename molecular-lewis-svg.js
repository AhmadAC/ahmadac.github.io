// molecular-lewis-svg.js - Pure SVG generator for molecular Lewis structures and ionic bracket formulas

export function createMolecularLewisSVG(opts = {}) {
    const molKey = String(opts.molecule || opts.mol || "O2").trim();
    const width = opts.width || 180;
    const height = opts.height || 110;

    const dot = (cx, cy) => `<circle class="mol-dot" cx="${cx}" cy="${cy}" r="3.2"/>`;
    const pairH = (cx, cy, gap = 8) => `${dot(cx - gap / 2, cy)}${dot(cx + gap / 2, cy)}`;
    const pairV = (cx, cy, gap = 8) => `${dot(cx, cy - gap / 2)}${dot(cx, cy + gap / 2)}`;
    const bondH = (x1, x2, y) => `<line class="mol-bond" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`;
    const bondLine = (x1, y1, x2, y2) => `<line class="mol-bond" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    const atom = (sym, x, y) => `<text class="mol-atom" x="${x}" y="${y}">${sym}</text>`;
    const bracket = (x, y, w, h) => `<path class="mol-bracket" d="M ${x + 8} ${y} H ${x} V ${y + h} H ${x + 8} M ${x + w - 8} ${y} H ${x + w} V ${y + h} H ${x + w - 8}"/>`;
    const charge = (txt, x, y) => `<text class="mol-charge" x="${x}" y="${y}">${txt}</text>`;

    let svgContent = "";

    switch (molKey) {
        // --- 1. OXYGEN MOLECULE (O2) ---
        case "O2":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("O", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)}
            `;
            break;
        case "O2_single":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("O", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)} ${pairH(65, 82)}
                ${pairH(135, 38)} ${pairV(155, 60)} ${pairH(135, 82)}
            `;
            break;
        case "O2_triple":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 54)}
                ${bondH(80, 120, 60)}
                ${bondH(80, 120, 66)}
                ${atom("O", 135, 60)}
                ${pairV(45, 60)} ${pairV(155, 60)}
            `;
            break;
        case "O2_no_lone":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("O", 135, 60)}
            `;
            break;
        case "O2_single_4":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("O", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)}
            `;
            break;
        case "O2_uneven":
            svgContent = `
                ${atom("O", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("O", 135, 60)}
                ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)} ${pairH(135, 82)}
            `;
            break;

        // --- 2. NITROGEN MOLECULE (N2) ---
        case "N2":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 54)}
                ${bondH(80, 120, 60)}
                ${bondH(80, 120, 66)}
                ${atom("N", 135, 60)}
                ${pairV(45, 60)} ${pairV(155, 60)}
            `;
            break;
        case "N2_double":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("N", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)}
            `;
            break;
        case "N2_single":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("N", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)} ${pairH(65, 82)}
                ${pairH(135, 38)} ${pairV(155, 60)} ${pairH(135, 82)}
            `;
            break;
        case "N2_no_lone":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 54)}
                ${bondH(80, 120, 60)}
                ${bondH(80, 120, 66)}
                ${atom("N", 135, 60)}
            `;
            break;
        case "N2_double_1":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("N", 135, 60)}
                ${pairV(45, 60)} ${pairV(155, 60)}
            `;
            break;
        case "N2_quad":
            svgContent = `
                ${atom("N", 65, 60)}
                ${bondH(80, 120, 51)}
                ${bondH(80, 120, 57)}
                ${bondH(80, 120, 63)}
                ${bondH(80, 120, 69)}
                ${atom("N", 135, 60)}
            `;
            break;

        // --- 3. FLUORINE MOLECULE (F2) ---
        case "F2":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("F", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)} ${pairH(65, 82)}
                ${pairH(135, 38)} ${pairV(155, 60)} ${pairH(135, 82)}
            `;
            break;
        case "F2_double":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("F", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)}
            `;
            break;
        case "F2_triple":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 54)}
                ${bondH(80, 120, 60)}
                ${bondH(80, 120, 66)}
                ${atom("F", 135, 60)}
                ${pairV(45, 60)} ${pairV(155, 60)}
            `;
            break;
        case "F2_no_lone":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("F", 135, 60)}
            `;
            break;
        case "F2_single_2":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 60)}
                ${atom("F", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)}
                ${pairH(135, 38)} ${pairV(155, 60)}
            `;
            break;
        case "F2_double_3":
            svgContent = `
                ${atom("F", 65, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("F", 135, 60)}
                ${pairH(65, 38)} ${pairV(45, 60)} ${pairH(65, 82)}
                ${pairH(135, 38)} ${pairV(155, 60)} ${pairH(135, 82)}
            `;
            break;

        // --- 4. CHLORINE MOLECULE (Cl2) ---
        case "Cl2":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 60)}
                ${atom("Cl", 140, 60)}
                ${pairH(60, 38)} ${pairV(38, 60)} ${pairH(60, 82)}
                ${pairH(140, 38)} ${pairV(162, 60)} ${pairH(140, 82)}
            `;
            break;
        case "Cl2_double":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 56)}
                ${bondH(80, 120, 64)}
                ${atom("Cl", 140, 60)}
                ${pairH(60, 38)} ${pairV(38, 60)}
                ${pairH(140, 38)} ${pairV(162, 60)}
            `;
            break;
        case "Cl2_triple":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 54)}
                ${bondH(80, 120, 60)}
                ${bondH(80, 120, 66)}
                ${atom("Cl", 140, 60)}
                ${pairV(38, 60)} ${pairV(162, 60)}
            `;
            break;
        case "Cl2_no_lone":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 60)}
                ${atom("Cl", 140, 60)}
            `;
            break;
        case "Cl2_single_2":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 60)}
                ${atom("Cl", 140, 60)}
                ${pairH(60, 38)} ${pairV(38, 60)}
                ${pairH(140, 38)} ${pairV(162, 60)}
            `;
            break;
        case "Cl2_uneven":
            svgContent = `
                ${atom("Cl", 60, 60)}
                ${bondH(80, 120, 60)}
                ${atom("Cl", 140, 60)}
                ${pairH(60, 38)} ${pairV(38, 60)}
                ${pairH(140, 38)} ${pairV(162, 60)} ${pairH(140, 82)} ${pairV(118, 60)}
            `;
            break;

        // --- 5. WATER MOLECULE (H2O, BENT) ---
        case "H2O_bent":
        case "H2O":
            svgContent = `
                ${atom("O", 100, 48)}
                ${pairH(100, 24)} ${pairV(122, 48)}
                ${bondLine(86, 58, 58, 80)}
                ${atom("H", 46, 88)}
                ${bondLine(114, 58, 142, 80)}
                ${atom("H", 154, 88)}
            `;
            break;
        case "H2O_linear":
            svgContent = `
                ${atom("H", 45, 60)}
                ${bondH(58, 88, 60)}
                ${atom("O", 100, 60)}
                ${bondH(112, 142, 60)}
                ${atom("H", 155, 60)}
                ${pairH(100, 38)} ${pairH(100, 82)}
            `;
            break;
        case "H2O_linear_no_lone":
            svgContent = `
                ${atom("H", 45, 60)}
                ${bondH(58, 88, 60)}
                ${atom("O", 100, 60)}
                ${bondH(112, 142, 60)}
                ${atom("H", 155, 60)}
            `;
            break;
        case "H2O_bent_1_lone":
            svgContent = `
                ${atom("O", 100, 48)}
                ${pairH(100, 24)}
                ${bondLine(86, 58, 58, 80)}
                ${atom("H", 46, 88)}
                ${bondLine(114, 58, 142, 80)}
                ${atom("H", 154, 88)}
            `;
            break;
        case "H2O_bent_no_lone":
            svgContent = `
                ${atom("O", 100, 48)}
                ${bondLine(86, 58, 58, 80)}
                ${atom("H", 46, 88)}
                ${bondLine(114, 58, 142, 80)}
                ${atom("H", 154, 88)}
            `;
            break;
        case "H2O_cyclic":
            svgContent = `
                ${atom("O", 100, 40)}
                ${bondLine(88, 48, 62, 80)}
                ${atom("H", 52, 88)}
                ${bondLine(65, 88, 135, 88)}
                ${atom("H", 148, 88)}
                ${bondLine(138, 80, 112, 48)}
                ${pairH(100, 20)}
            `;
            break;

        // --- 6. CARBON DIOXIDE (CO2, LINEAR) ---
        case "CO2_linear":
        case "CO2":
            svgContent = `
                ${pairH(45, 38)} ${pairV(25, 60)}
                ${atom("O", 45, 60)}
                ${bondH(60, 85, 56)}
                ${bondH(60, 85, 64)}
                ${atom("C", 100, 60)}
                ${bondH(115, 140, 56)}
                ${bondH(115, 140, 64)}
                ${atom("O", 155, 60)}
                ${pairH(155, 38)} ${pairV(175, 60)}
            `;
            break;
        case "CO2_bent":
            svgContent = `
                ${atom("C", 100, 46)}
                ${bondLine(88, 52, 60, 78)}
                ${bondLine(86, 57, 58, 83)}
                ${atom("O", 48, 88)}
                ${pairH(48, 108)} ${pairV(26, 88)}
                ${bondLine(112, 52, 140, 78)}
                ${bondLine(114, 57, 142, 83)}
                ${atom("O", 152, 88)}
                ${pairH(152, 108)} ${pairV(174, 88)}
            `;
            break;
        case "CO2_single":
            svgContent = `
                ${pairH(45, 38)} ${pairV(25, 60)} ${pairH(45, 82)}
                ${atom("O", 45, 60)}
                ${bondH(60, 85, 60)}
                ${atom("C", 100, 60)}
                ${pairH(100, 38)}
                ${bondH(115, 140, 60)}
                ${atom("O", 155, 60)}
                ${pairH(155, 38)} ${pairV(175, 60)} ${pairH(155, 82)}
            `;
            break;
        case "CO2_triple_single":
            svgContent = `
                ${pairV(25, 60)}
                ${atom("O", 45, 60)}
                ${bondH(60, 85, 54)}
                ${bondH(60, 85, 60)}
                ${bondH(60, 85, 66)}
                ${atom("C", 100, 60)}
                ${bondH(115, 140, 60)}
                ${atom("O", 155, 60)}
                ${pairH(155, 38)} ${pairV(175, 60)} ${pairH(155, 82)}
            `;
            break;
        case "CO2_no_lone":
            svgContent = `
                ${atom("O", 45, 60)}
                ${bondH(60, 85, 56)}
                ${bondH(60, 85, 64)}
                ${atom("C", 100, 60)}
                ${bondH(115, 140, 56)}
                ${bondH(115, 140, 64)}
                ${atom("O", 155, 60)}
            `;
            break;
        case "CO2_c_lone":
            svgContent = `
                ${pairH(45, 38)} ${pairV(25, 60)}
                ${atom("O", 45, 60)}
                ${bondH(60, 85, 56)}
                ${bondH(60, 85, 64)}
                ${atom("C", 100, 60)}
                ${pairH(100, 36)} ${pairH(100, 84)}
                ${bondH(115, 140, 56)}
                ${bondH(115, 140, 64)}
                ${atom("O", 155, 60)}
                ${pairH(155, 38)} ${pairV(175, 60)}
            `;
            break;

        // --- 7. SODIUM CHLORIDE (NaCl, IONIC BRACKETS) ---
        case "NaCl_ionic":
        case "NaCl":
            svgContent = `
                ${bracket(30, 30, 50, 60)}
                ${atom("Na", 55, 60)}
                ${charge("+", 84, 38)}

                ${bracket(105, 30, 56, 60)}
                ${pairH(133, 40)} ${pairH(133, 80)}
                ${pairV(115, 60)} ${pairV(151, 60)}
                ${atom("Cl", 133, 60)}
                ${charge("-", 165, 38)}
            `;
            break;
        case "NaCl_covalent":
            svgContent = `
                ${atom("Na", 65, 60)}
                ${bondH(85, 120, 60)}
                ${atom("Cl", 140, 60)}
                ${pairH(140, 38)} ${pairV(162, 60)} ${pairH(140, 82)}
            `;
            break;
        case "NaCl_reverse":
            svgContent = `
                ${bracket(30, 30, 50, 60)}
                ${atom("Na", 55, 60)}
                ${charge("-", 84, 38)}

                ${bracket(105, 30, 56, 60)}
                ${pairH(133, 40)} ${pairH(133, 80)}
                ${pairV(115, 60)} ${pairV(151, 60)}
                ${atom("Cl", 133, 60)}
                ${charge("+", 165, 38)}
            `;
            break;
        case "NaCl_no_charges":
            svgContent = `
                ${bracket(30, 30, 50, 60)}
                ${atom("Na", 55, 60)}

                ${bracket(105, 30, 56, 60)}
                ${pairH(133, 40)} ${pairH(133, 80)}
                ${pairV(115, 60)} ${pairV(151, 60)}
                ${atom("Cl", 133, 60)}
            `;
            break;
        case "NaCl_6_dots":
            svgContent = `
                ${bracket(30, 30, 50, 60)}
                ${atom("Na", 55, 60)}
                ${charge("+", 84, 38)}

                ${bracket(105, 30, 56, 60)}
                ${pairH(133, 40)} ${pairH(133, 80)}
                ${pairV(115, 60)}
                ${atom("Cl", 133, 60)}
                ${charge("-", 165, 38)}
            `;
            break;
        case "NaCl_dots_on_na":
            svgContent = `
                ${bracket(30, 30, 50, 60)}
                ${pairH(55, 40)} ${pairH(55, 80)} ${pairV(40, 60)} ${pairV(70, 60)}
                ${atom("Na", 55, 60)}
                ${charge("+", 84, 38)}

                ${bracket(105, 30, 56, 60)}
                ${atom("Cl", 133, 60)}
                ${charge("-", 165, 38)}
            `;
            break;

        // --- 8. MAGNESIUM CHLORIDE (MgCl2, IONIC BRACKETS) ---
        case "MgCl2_ionic":
        case "MgCl2":
            svgContent = `
                ${bracket(12, 34, 46, 52)}
                ${pairH(35, 42, 6)} ${pairH(35, 78, 6)} ${pairV(20, 60, 6)} ${pairV(50, 60, 6)}
                ${atom("Cl", 35, 60)}
                ${charge("-", 60, 42)}

                ${bracket(74, 34, 48, 52)}
                ${atom("Mg", 98, 60)}
                ${charge("2+", 124, 42)}

                ${bracket(136, 34, 46, 52)}
                ${pairH(159, 42, 6)} ${pairH(159, 78, 6)} ${pairV(144, 60, 6)} ${pairV(174, 60, 6)}
                ${atom("Cl", 159, 60)}
                ${charge("-", 184, 42)}
            `;
            break;
        case "MgCl2_covalent":
            svgContent = `
                ${atom("Cl", 35, 60)}
                ${pairH(35, 38)} ${pairV(15, 60)} ${pairH(35, 82)}
                ${bondH(55, 80, 60)}
                ${atom("Mg", 100, 60)}
                ${bondH(120, 145, 60)}
                ${atom("Cl", 165, 60)}
                ${pairH(165, 38)} ${pairV(185, 60)} ${pairH(165, 82)}
            `;
            break;
        case "MgCl2_single_plus":
            svgContent = `
                ${bracket(12, 34, 46, 52)}
                ${pairH(35, 42, 6)} ${pairH(35, 78, 6)} ${pairV(20, 60, 6)} ${pairV(50, 60, 6)}
                ${atom("Cl", 35, 60)}
                ${charge("-", 60, 42)}

                ${bracket(74, 34, 48, 52)}
                ${atom("Mg", 98, 60)}
                ${charge("+", 124, 42)}

                ${bracket(136, 34, 46, 52)}
                ${pairH(159, 42, 6)} ${pairH(159, 78, 6)} ${pairV(144, 60, 6)} ${pairV(174, 60, 6)}
                ${atom("Cl", 159, 60)}
                ${charge("-", 184, 42)}
            `;
            break;
        case "MgCl2_no_dots":
            svgContent = `
                ${bracket(12, 34, 46, 52)}
                ${atom("Cl", 35, 60)}
                ${charge("-", 60, 42)}

                ${bracket(74, 34, 48, 52)}
                ${atom("Mg", 98, 60)}
                ${charge("2+", 124, 42)}

                ${bracket(136, 34, 46, 52)}
                ${atom("Cl", 159, 60)}
                ${charge("-", 184, 42)}
            `;
            break;
        case "MgCl2_reverse":
            svgContent = `
                ${bracket(12, 34, 46, 52)}
                ${pairH(35, 42, 6)} ${pairH(35, 78, 6)} ${pairV(20, 60, 6)} ${pairV(50, 60, 6)}
                ${atom("Cl", 35, 60)}
                ${charge("+", 60, 42)}

                ${bracket(74, 34, 48, 52)}
                ${atom("Mg", 98, 60)}
                ${charge("2-", 124, 42)}

                ${bracket(136, 34, 46, 52)}
                ${pairH(159, 42, 6)} ${pairH(159, 78, 6)} ${pairV(144, 60, 6)} ${pairV(174, 60, 6)}
                ${atom("Cl", 159, 60)}
                ${charge("+", 184, 42)}
            `;
            break;
        case "MgCl2_packed":
            svgContent = `
                ${bracket(30, 30, 54, 60)}
                ${atom("Mg", 57, 60)}
                ${charge("2+", 86, 38)}

                ${bracket(106, 30, 58, 60)}
                ${pairH(135, 40)} ${pairH(135, 80)} ${pairV(116, 60)} ${pairV(154, 60)}
                ${atom("Cl₂", 135, 60)}
                ${charge("2-", 166, 38)}
            `;
            break;

        // --- 9. METHANE (CH4) ---
        case "CH4_tetra":
        case "CH4":
            svgContent = `
                ${atom("H", 100, 22)}
                ${bondLine(100, 32, 100, 48)}
                ${atom("H", 52, 60)}
                ${bondH(64, 88, 60)}
                ${atom("C", 100, 60)}
                ${bondH(112, 136, 60)}
                ${atom("H", 148, 60)}
                ${bondLine(100, 72, 100, 88)}
                ${atom("H", 100, 98)}
            `;
            break;
        case "CH4_lone":
            svgContent = `
                ${pairH(100, 26)}
                ${atom("H", 52, 60)}
                ${bondH(64, 88, 60)}
                ${atom("C", 100, 60)}
                ${bondH(112, 136, 60)}
                ${atom("H", 148, 60)}
                ${bondLine(100, 72, 100, 88)}
                ${atom("H", 100, 98)}
            `;
            break;
        case "CH4_double":
            svgContent = `
                ${atom("H", 100, 22)}
                ${bondLine(97, 32, 97, 48)}
                ${bondLine(103, 32, 103, 48)}
                ${atom("H", 52, 60)}
                ${bondH(64, 88, 60)}
                ${atom("C", 100, 60)}
                ${bondH(112, 136, 60)}
                ${atom("H", 148, 60)}
            `;
            break;
        case "CH4_3h":
            svgContent = `
                ${atom("H", 100, 22)}
                ${bondLine(100, 32, 100, 48)}
                ${atom("H", 52, 60)}
                ${bondH(64, 88, 60)}
                ${atom("C", 100, 60)}
                ${bondH(112, 136, 60)}
                ${atom("H", 148, 60)}
            `;
            break;
        case "CH4_5h":
            svgContent = `
                ${atom("H", 100, 18)}
                ${bondLine(100, 26, 100, 48)}
                ${atom("H", 48, 45)}
                ${bondLine(60, 50, 88, 56)}
                ${atom("H", 48, 75)}
                ${bondLine(60, 70, 88, 64)}
                ${atom("C", 100, 60)}
                ${bondH(112, 136, 60)}
                ${atom("H", 148, 60)}
                ${bondLine(100, 72, 100, 92)}
                ${atom("H", 100, 102)}
            `;
            break;
        case "CH4_h_bonded":
            svgContent = `
                ${atom("H", 35, 60)}
                ${bondH(45, 65, 60)}
                ${atom("H", 75, 60)}
                ${bondH(85, 105, 60)}
                ${atom("C", 118, 60)}
                ${bondH(128, 148, 60)}
                ${atom("H", 158, 60)}
                ${bondLine(118, 72, 118, 88)}
                ${atom("H", 118, 98)}
            `;
            break;

        // --- 10. AMMONIA (NH3, PYRAMIDAL) ---
        case "NH3_pyramidal":
        case "NH3":
            svgContent = `
                ${pairH(100, 26)}
                ${atom("N", 100, 48)}
                ${bondLine(86, 58, 58, 82)}
                ${atom("H", 48, 90)}
                ${bondLine(100, 62, 100, 82)}
                ${atom("H", 100, 92)}
                ${bondLine(114, 58, 142, 82)}
                ${atom("H", 152, 90)}
            `;
            break;
        case "NH3_no_lone":
            svgContent = `
                ${atom("N", 100, 48)}
                ${bondLine(86, 58, 58, 82)}
                ${atom("H", 48, 90)}
                ${bondLine(100, 62, 100, 82)}
                ${atom("H", 100, 92)}
                ${bondLine(114, 58, 142, 82)}
                ${atom("H", 152, 90)}
            `;
            break;
        case "NH3_2_lone":
            svgContent = `
                ${pairH(100, 22)} ${pairV(124, 48)}
                ${atom("N", 100, 48)}
                ${bondLine(86, 58, 58, 82)}
                ${atom("H", 48, 90)}
                ${bondLine(100, 62, 100, 82)}
                ${atom("H", 100, 92)}
                ${bondLine(114, 58, 142, 82)}
                ${atom("H", 152, 90)}
            `;
            break;
        case "NH3_linear":
            svgContent = `
                ${atom("H", 40, 60)}
                ${bondH(52, 86, 60)}
                ${atom("N", 100, 60)}
                ${bondH(114, 148, 60)}
                ${atom("H", 160, 60)}
                ${bondLine(100, 72, 100, 88)}
                ${atom("H", 100, 98)}
            `;
            break;
        case "NH3_double":
            svgContent = `
                ${pairH(100, 26)}
                ${atom("N", 100, 48)}
                ${bondLine(84, 56, 56, 80)}
                ${bondLine(88, 60, 60, 84)}
                ${atom("H", 48, 90)}
                ${bondLine(114, 58, 142, 82)}
                ${atom("H", 152, 90)}
            `;
            break;
        case "NH3_4h":
            svgContent = `
                ${atom("H", 100, 20)}
                ${bondLine(100, 28, 100, 44)}
                ${atom("N", 100, 54)}
                ${bondLine(86, 64, 58, 86)}
                ${atom("H", 48, 94)}
                ${bondLine(100, 68, 100, 86)}
                ${atom("H", 100, 96)}
                ${bondLine(114, 64, 142, 86)}
                ${atom("H", 152, 94)}
            `;
            break;

        default:
            svgContent = `
                ${atom(molKey, 100, 60)}
            `;
            break;
    }

    return `<svg class="molecular-lewis-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" width="${width}" height="${height}">
        ${svgContent}
    </svg>`;
}