// =====================================================
// PLANNING MODULE INDEX CMC PRO
//
// Architecture:
//
// Controller
//      |
//      v
// services/planning
//
//      planningService
//             |
//             v
//      planningSolver
//             |
//             v
//      backtracking
//
// IMPORTANT:
// Le planning CONSOMME les affectations existantes.
// Il ne crÃ©e jamais d'affectation.
//
// =====================================================



// =====================================================
// SERVICE PRINCIPAL
// =====================================================


const planningService =

require("./services/planningService");





// =====================================================
// GENERATEUR DE SLOTS
// =====================================================


const slotGenerator =

require("./generators/slotGenerator");





// =====================================================
// SOLVER
// =====================================================


const planningSolver =

require("./solver/planningSolver");



const backtracking =

require("./solver/backtracking");



const constraintChecker =

require("./solver/constraintChecker");





// =====================================================
// DIAGNOSTIC
// =====================================================


const planningDiagnostic =

require("./planningDiagnostic");







// =====================================================
// EXPORT
// =====================================================


module.exports = {

    // Exposer l'API complète du service principal. Les contrôleurs importent ce
    // module, pas directement services/planningService.
    ...planningService,




    // ===============================
    // SERVICES
    // ===============================


    createSemesterPlanning:

    planningService.createSemesterPlanning,



    getPlanning:

    planningService.getPlanning,



    getProgression:

    planningService.getProgression,


    getPlanningStatus:

    planningService.getPlanningStatus,


    // Agrégation complète utilisée par la page Dashboard.
    getDashboard:

    planningService.getDashboard,


    getArchivedPlannings:

    planningService.getArchivedPlannings,


    getArchivedPlanning:

    planningService.getArchivedPlanning,


    refreshPlanningProgress:

    planningService.refreshPlanningProgress,

cleanPlanning:

    planningService.cleanPlanning,







    // ===============================
    // GENERATION
    // ===============================


    slotGenerator,







    // ===============================
    // SOLVER
    // ===============================


    planningSolver,


    backtracking,


    constraintChecker,






    // ===============================
    // DIAGNOSTIC
    // ===============================


    planningDiagnostic



};
