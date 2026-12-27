#include "InvocationRitualClock.h"
#include <iomanip>
#include <iostream>
#include <limits>

int main()
{
    using Abyssarium::Ritual::Sample;
    if (Sample(std::numeric_limits<double>::quiet_NaN(), false, true).Phase != -1) return 1;
    std::cout << std::setprecision(17);
    for (int Ms = -1; Ms <= 3600; ++Ms)
        for (int Mask = 0; Mask < 4; ++Mask)
        {
            const auto F = Sample(Ms / 1000.0, Mask & 1, Mask & 2);
            std::cout << F.Phase << ' ' << F.Progress << ' ' << F.Age << ' '
                      << F.Light << ' ' << F.Scale << '\n';
        }
}
