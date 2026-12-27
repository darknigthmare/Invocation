#include "InvocationRitualClock.h"
#include "InvocationShardCloud.h"
#include <iostream>

int main()
{
    using namespace Abyssarium::Ritual;
    Glass::Cloud Cloud{};
    constexpr float Cameras[][2] = {{800, 0}, {0, 0}, {-16, 480}, {-440, -55}};
    for (int Tick = 0; Tick < 216; ++Tick)
    {
        const auto Frame = Sample(Tick / 60.0, false, true);
        const auto& Eye = Cameras[Tick % 4];
        Glass::Scatter(Cloud, static_cast<float>(Frame.Age), static_cast<float>(Frame.Phase + Frame.Progress),
            Eye[0], Eye[1], Tick % 5 == 0 ? .26f : 1.f);
        for (const auto& Shard : Cloud)
        {
            for (const auto& V : Shard)
            {
                const float Result[] = {V.Position.X, V.Position.Y, V.Position.Z, V.Edge, V.Tint, V.Alpha};
                std::cout.write(reinterpret_cast<const char*>(Result), sizeof(Result));
            }
        }
    }
    return std::cout ? 0 : 1;
}
