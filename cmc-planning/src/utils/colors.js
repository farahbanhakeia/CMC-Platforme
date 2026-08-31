const colors = [


    // Bleu
    "#2563eb",

    // Vert
    "#16a34a",

    // Rouge
    "#dc2626",

    // Violet
    "#9333ea",

    // Orange
    "#ea580c",

    // Rose
    "#db2777",

    // Cyan
    "#0891b2",

    // Indigo
    "#4f46e5",

    // Jaune foncé
    "#ca8a04",

    // Émeraude
    "#059669",

    // Fuchsia
    "#c026d3",

    // Bleu ciel
    "#0284c7",

    // Lime
    "#65a30d",

    // Ambre
    "#d97706",

    // Rouge clair
    "#ef4444",

    // Gris bleu
    "#475569",

    // Turquoise
    "#0d9488",

    // Mauve
    "#7c3aed",

    // Rose foncé
    "#be123c",

    // Bleu nuit
    "#1e40af",

    // Vert forêt
    "#166534",

    // Marron
    "#92400e",

    // Gris
    "#374151",

    // Violet clair
    "#a855f7",

    // Bleu glacier
    "#0369a1"

];



export function getGroupColor(index){

    return colors[
        index % colors.length
    ];

}