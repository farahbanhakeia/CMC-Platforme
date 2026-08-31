// =====================================================
// WEEK UTILS CMC PRO FINAL
//
// Utilitaires gestion semaines planning
//
// Rôle:
//
// - Calcul semaine pédagogique
// - Calcul durée planning
// - Suivi progression modules
// - Détection fin planning
//
// =====================================================




// =====================================================
// NORMALISATION DATE
// =====================================================


function normalizeDate(date){


    return new Date(date);


}







// =====================================================
// NUMERO SEMAINE PEDAGOGIQUE
//
// Exemple:
//
// date début : 01/09/2026
//
// une date après 7 jours
//
// => semaine 2
//
// =====================================================


function getWeekNumber(

    dateDebut,

    dateCourante

){



    const start =

    normalizeDate(dateDebut);



    const current =

    normalizeDate(dateCourante);






    const difference =

    current.getTime()
    -
    start.getTime();







    const days =

    Math.floor(

        difference
        /
        (
            1000
            *
            60
            *
            60
            *
            24
        )

    );







    return (

        Math.floor(

            days / 7

        )

        +

        1

    );



}









// =====================================================
// CALCUL SEMAINES NECESSAIRES
//
// Maximum des modules
//
// Exemple:
//
// 30h
//
// 30 / 2.5
//
// = 12 semaines
//
// =====================================================


function calculateWeeksFromHours(

    hours

){



    const total =

    Number(hours || 0);





    if(total <=0)

        return 1;





    return Math.ceil(

        total / 2.5

    );


}









// =====================================================
// TROUVER MODULE LE PLUS LONG
//
// Utilisé pour définir
// durée totale planning groupe
//
// =====================================================


function getMaximumModuleHours(

    modules

){



    let max = 0;





    modules.forEach(m=>{



        const h =

        Number(

            m.nbr_heures
            ||
            m.heures_prevues
            ||
            0

        );





        if(h > max)

            max = h;



    });







    return max;



}









// =====================================================
// CALCUL FIN PLANNING
//
// Retourne true lorsque
// tous les modules terminés
//
// =====================================================


function isPlanningFinished(

    affectations

){



    if(

        !affectations
        ||
        affectations.length===0

    )

        return false;







    return affectations.every(a=>{



        const prevu =

        Number(

            a.heures_prevues
            ||
            0

        );





        const realise =

        Number(

            a.heures_planifiees
            ||
            0

        );






        return realise >= prevu;



    });



}









// =====================================================
// CALCUL HEURES RESTANTES
// =====================================================


function getRemainingHours(

    affectation

){



    const prevues =

    Number(

        affectation.heures_prevues
        ||
        0

    );




    const planifiees =

    Number(

        affectation.heures_planifiees
        ||
        0

    );






    return Math.max(

        prevues-planifiees,

        0

    );



}









// =====================================================
// POURCENTAGE AVANCEMENT
// =====================================================


function getProgressPercentage(

    affectation

){



    const total =

    Number(

        affectation.heures_prevues
        ||
        0

    );



    const actuel =

    Number(

        affectation.heures_planifiees
        ||
        0

    );







    if(total===0)

        return 0;







    return Math.round(

        (
            actuel * 100
        )
        /
        total

    );



}









// =====================================================
// EXPORT
// =====================================================


module.exports={


    getWeekNumber,


    calculateWeeksFromHours,


    getMaximumModuleHours,


    isPlanningFinished,


    getRemainingHours,


    getProgressPercentage


};