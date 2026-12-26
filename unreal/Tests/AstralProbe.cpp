#include "InvocationAstralRules.h"

#include <cassert>
#include <iostream>
#include <string>
#include <vector>

// The driver sends one request per line. A tab separates optional fields.
int main()
{
    using namespace Abyssarium::Astral;
    // Defensive checks for inputs the reference simulation cannot store.
    for (int D2 = 0; D2 <= Radius * Radius; ++D2)
    {
        const int D = Distance(D2);
        assert(D * D <= D2 && (D + 1) * (D + 1) > D2);
    }
    for (Stock S : {Stock{-1, 1, 1}, Stock{100, 1, 1}, Stock{0, -1, 1}, Stock{0, 1, -1}})
    {
        const auto R = Evaluate("LIQ-001", 60, Stars.data(), static_cast<int>(Stars.size()), S);
        assert(R.Error && std::string_view(R.Error) == "Invalid astral stock");
        assert(R.After.OpenMl == S.OpenMl && R.After.Sealed == S.Sealed && R.After.Crystals == S.Crystals);
    }
    std::string Liquid;
    int DoseMl, Count;
    Stock Before{};
    while (std::cin >> Liquid >> DoseMl >> Before.OpenMl >> Before.Sealed >> Before.Crystals >> Count)
    {
        if (Count < 0 || Count > MaxSamples + 1) return 1;
        std::vector<Point> Path(static_cast<std::size_t>(Count));
        for (auto& P : Path) if (!(std::cin >> P.X >> P.Y)) return 1;
        const Preview R = Evaluate(Liquid, DoseMl, Path.data(), Count, Before);
        std::cout << (R.Error ? R.Error : "ok")
                  << '\t' << R.After.OpenMl << '\t' << R.After.Sealed << '\t' << R.After.Crystals
                  << '\t' << R.Direction << '\t' << R.Score << '\t' << R.Grade
                  << '\t' << R.StabilityPercent << '\t' << R.ScalePercent << '\t' << R.Wings
                  << '\t' << R.Palette << '\t' << R.Tail << '\n';
    }
    return std::cin.eof() ? 0 : 1;
}
