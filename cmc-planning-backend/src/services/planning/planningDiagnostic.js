// =====================================================
// PLANNING DIAGNOSTIC CMC PRO
//
// Vérification avant génération planning
//
// IMPORTANT:
// Ce fichier ne crée rien.
//
// Il analyse seulement:
//
// Affectations existantes
// Formateurs
// Disponibilités
// Salles
//
// =====================================================



// =====================================================
// DIAGNOSTIC PRINCIPAL
// =====================================================


async function runPlanningDiagnostic({

    affectations = [],

    salles = [],

    disponibilites = []

}) {


    console.log(
        "\n================================="
    );


    console.log(
        "🔎 PLANNING DIAGNOSTIC"
    );


    console.log(
        "=================================\n"
    );



    const result = {


        totalAffectations:
            affectations.length,


        totalSalles:
            salles.length,


        totalDisponibilites:
            disponibilites.length,



        erreurs: [],


        warnings: [],


        infos: []

    };






    // =====================================================
    // VERIFICATION AFFECTATIONS
    // =====================================================


    if(!affectations.length){


        result.erreurs.push(
            "Aucune affectation trouvée."
        );


        return result;

    }





    console.log(
        "AFFECTATIONS:",
        affectations.length
    );





    for(const aff of affectations){



        const groupe =
        aff.groupe?.nom
        ||
        aff.groupe;



        const module =
        aff.module?.nom
        ||
        aff.module;



        const formateur =
        aff.formateur
        ?
        (
            aff.formateur.nom
            +" "+
            aff.formateur.prenom
        )
        :
        "undefined";





        console.log(
            `${groupe} | ${module} | ${formateur}`
        );





        // Groupe absent

        if(!aff.groupe){


            result.erreurs.push({

                type:
                "GROUPE_MANQUANT",

                affectation:aff._id

            });


        }




        // Module absent


        if(!aff.module){


            result.erreurs.push({

                type:
                "MODULE_MANQUANT",

                affectation:aff._id

            });


        }




        // Formateur null

        if(!aff.formateur){


            result.warnings.push({

                type:
                "FORMATEUR_NON_AFFECTE",


                groupe,
                module

            });


        }



    }









    // =====================================================
    // VERIFICATION SALLES
    // =====================================================



    if(salles.length===0){


        result.erreurs.push(
            "Aucune salle disponible."
        );


    }
    else{


        result.infos.push(
            `${salles.length} salles disponibles`
        );


    }









    // =====================================================
    // VERIFICATION DISPONIBILITES FORMATEURS
    // =====================================================



    if(disponibilites.length===0){


        result.warnings.push(
            "Aucune disponibilité formateur trouvée."
        );


        result.warnings.push(
            "Le moteur utilisera des créneaux libres."
        );


    }
    else{


        result.infos.push(

            `${disponibilites.length} disponibilités formateurs`

        );


    }










    // =====================================================
    // GROUPES
    // =====================================================



    const groupes =
    new Set();



    affectations.forEach(a=>{


        if(a.groupe){


            groupes.add(
                a.groupe._id
                ?
                a.groupe._id.toString()
                :
                a.groupe.toString()
            );


        }


    });





    result.infos.push(

        `${groupes.size} groupes concernés`

    );









    // =====================================================
    // RESUME
    // =====================================================


    console.log(
        "\n========== RESULTAT =========="
    );



    console.log(
        "Erreurs:",
        result.erreurs.length
    );


    console.log(
        "Warnings:",
        result.warnings.length
    );


    console.log(
        "Infos:",
        result.infos.length
    );



    console.log(
        "==============================\n"
    );





    return result;


}









// =====================================================
// VERIFIER SI GENERATION POSSIBLE
// =====================================================


function canGenerate(result){


    return (
        result.erreurs.length === 0
    );


}









module.exports = {


    runPlanningDiagnostic,


    canGenerate


};