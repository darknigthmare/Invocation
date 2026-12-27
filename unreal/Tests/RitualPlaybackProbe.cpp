#include "InvocationRitualPlayback.h"

#include <iomanip>
#include <iostream>
#include <limits>
#include <string>

int main()
{
    using namespace Abyssarium::Ritual;
    Playback Clock;
    Clock.Start(false, true);
    if (!Clock.Advance(std::numeric_limits<double>::quiet_NaN()).Finished || Clock.Cancel()) return 1;
    Clock.Start(true, false);
    if (!Clock.Advance(std::numeric_limits<double>::infinity()).Finished || Clock.IsPlaying()) return 2;

    std::cout << std::setprecision(17);
    std::string Operation;
    int Argument = 0;
    while (std::cin >> Operation >> Argument)
    {
        if (Operation == "signature")
        {
            std::string Id;
            if (!(std::cin >> Id)) return 3;
            std::cout << Signature(Id, Argument & 1, Argument & 2) << '\n';
            continue;
        }

        bool ClosedPrevious = false;
        Update Step;
        if (Operation == "start")
        {
            ClosedPrevious = Clock.Cancel();
            Step = Clock.Start(Argument & 1, Argument & 2);
        }
        else if (Operation == "time") Step = Clock.Advance(Argument / 1000.0);
        else if (Operation == "cancel") Step.Finished = Clock.Cancel();
        else return 4;

        const auto& F = Step.Value;
        std::cout << F.Phase << ' ' << F.Progress << ' ' << F.Age << ' ' << F.Light << ' ' << F.Scale;
        if (ClosedPrevious || Step.Finished) std::cout << " -1";
        if (Step.Entered) std::cout << ' ' << F.Phase;
        std::cout << '\n';
    }
    return 0;
}
