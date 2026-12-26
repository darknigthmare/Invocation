#include "InvocationMirrorRules.h"
#include <iostream>
#include <string>

using namespace Abyssarium::Mirror;

int main()
{
    std::uint64_t Seed = 41;
    for (const char* Bad : {"", "-1", "+0", "03", " 1", "1a", "1.0", "18446744073709551616", "100000000000000000000"})
        if (ParseSeed(Bad, Seed) || Seed != 41) return 1;
    for (const Dossier Bad : {
        Dossier{Phase::Idle, true}, Dossier{Phase::Scan, true, true, -1},
        Dossier{Phase::Scan, true, true, MaxMistakes + 1}, Dossier{Phase::Scan, false, false, 0, 1},
        Dossier{Phase::Clear, true, false}, Dossier{Phase::Crossing, true, true, 0, 0},
        Dossier{Phase::Crossing, true, true, 0, 4}})
        if (Valid(Bad)) return 2;

    std::string Decimal;
    int Stage, Action;
    Dossier Before;
    Conditions Room{};
    while (std::cin >> Decimal >> Stage >> Before.Prism >> Before.Pulse >> Before.Mistakes >> Before.Step
                    >> Action >> Room.Exploring >> Room.Known >> Room.Compatible >> Room.Powered
                    >> Room.OccupiedByOther >> Room.PackEnabled)
    {
        if (!ParseSeed(Decimal, Seed)) return 3;
        Before.Stage = static_cast<Phase>(Stage);
        const auto Result = Evaluate(Seed, Before, static_cast<Command>(Action), Room);
        const auto& After = Result.After;
        if (!Valid(After)) return 4;
        const auto Board = Readings(Seed, After);
        std::cout << (Result.Error ? Result.Error : "ok") << '\t'
                  << static_cast<int>(After.Stage) << ' ' << After.Prism << ' ' << After.Pulse << ' '
                  << After.Mistakes << ' ' << After.Step << ' ' << Result.Missed << ' ' << Result.ReportSide;
        for (const auto& Value : {Board.Target, Board.Left, Board.Right})
            std::cout << ' ' << Value.Symbol << ' ' << Value.Beats;
        for (bool Subject : {false, true})
            for (bool Destination : {false, true})
                std::cout << ' ' << BlocksTransfer(After, Subject, Destination);
        std::cout << '\n';
    }
    return std::cin.eof() ? 0 : 5;
}
