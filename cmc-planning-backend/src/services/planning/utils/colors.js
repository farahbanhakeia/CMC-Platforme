// =====================================================
// COLORS UTILS CMC PRO
//
// Gestion couleurs planning
//
// Objectif:
//
// - Même module = même couleur
// - Couleurs stables entre générations
// - Compatible FullCalendar
//
// =====================================================



const COLORS = [


"#2563EB", // bleu

"#16A34A", // vert

"#DC2626", // rouge

"#9333EA", // violet

"#EA580C", // orange

"#0891B2", // cyan

"#CA8A04", // jaune

"#BE185D", // rose

"#475569", // gris

"#059669"  // emerald


];









// =====================================================
// HASH NOM MODULE
// =====================================================


function hashString(

text

){



let hash = 0;




if(!text)

return 0;





for(

let i=0;

i<text.length;

i++

){



hash =

text.charCodeAt(i)

+

((hash << 5)-hash);



}





return Math.abs(hash);



}









// =====================================================
// COULEUR MODULE
// =====================================================


function getModuleColor(

module

){



let name = "";






if(

typeof module === "string"

){

name = module;


}

else if(module?.nom){


name = module.nom;


}

else if(module?._id){


name = String(module._id);


}









const index =

hashString(name)

%

COLORS.length;








return COLORS[index];



}









// =====================================================
// COULEUR TYPE SEANCE
// =====================================================


function getTypeColor(

type

){



switch(

String(type).toUpperCase()

){



case "TP":

return "#16A34A";





case "TD":

return "#EA580C";





case "EXAMEN":

return "#DC2626";





case "COURS":

default:

return "#2563EB";



}



}









module.exports={



COLORS,


getModuleColor,


getTypeColor



};