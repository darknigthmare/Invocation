#include "InvocationTideRules.h"
#include <iostream>
#include <vector>

int main()
{
    using namespace Abyssarium::Tide;
    int IchorMl = 0, Turns = 0;
    Stock Before{};
    std::size_t Count = 0;
    while (std::cin >> IchorMl >> Turns >> Before.OpenIchorMl >> Before.OpenEctoplasmMl
           >> Before.SealedIchor >> Before.SealedEctoplasm >> Before.Obsidian >> Count)
    {
        if (Count > MaxSamples + 1) return 1;
        std::vector<Point> Points(Count);
        for (Point& P : Points)
        {
            if (!(std::cin >> P.X >> P.Y)) return 1;
        }
        const auto P = Evaluate(Recognise(Points.data(), Points.size()), IchorMl, Turns, Before);
        std::cout << (P.Error ? P.Error : "ok")
                  << '\t' << P.After.OpenIchorMl << '\t' << P.After.OpenEctoplasmMl
                  << '\t' << P.After.SealedIchor << '\t' << P.After.SealedEctoplasm
                  << '\t' << P.After.Obsidian << '\t' << P.Motif << '\t' << P.Palette << '\t' << P.Tail
                  << '\t' << P.Eyes << '\t' << P.ScalePercent << '\t' << P.StabilityPercent
                  << '\t' << P.Pollution << '\n';
    }
    return std::cin.eof() ? 0 : 1;
}
