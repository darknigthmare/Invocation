#include "InvocationRitualClock.h"
#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>

static float smoothstep(float Low, float High, float X)
{
    const float T = std::clamp((X - Low) / (High - Low), 0.f, 1.f);
    return T * T * (3.f - 2.f * T);
}

int main()
{
    using namespace std;
    cout << setprecision(9);
    for (int Tick = 0; Tick < 216; ++Tick)
    {
        const auto Frame = Abyssarium::Ritual::Sample(Tick / 60.0, false, true);
        const float RitualAge = Frame.Age;
        const float Cue = Frame.Phase + Frame.Progress;
        for (int ChipIndex = 0; ChipIndex < 42; ++ChipIndex)
        {
            float OutX, OutY, OutZ, Tumble, Roll, Crumble, Impact;
#include "../Niagara/WatchShards.ush"
            cout << OutX << ' ' << OutY << ' ' << OutZ << ' ' << Tumble << ' '
                 << Roll << ' ' << Crumble << ' ' << Impact << '\n';
        }
    }
}
