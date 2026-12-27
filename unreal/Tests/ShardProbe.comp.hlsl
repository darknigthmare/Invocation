// Standalone syntax probe only. No Unreal headers or Niagara graph required.
RWStructuredBuffer<float4> Samples : register(u0);
cbuffer Frame : register(b0) { float RitualAge; float Cue; };
[numthreads(42,1,1)]
void main(uint3 Id : SV_DispatchThreadID)
{
    int ChipIndex = int(Id.x);
    float OutX, OutY, OutZ, Tumble, Roll, Crumble, Impact;
#include "../Niagara/WatchShards.ush"
    Samples[2 * ChipIndex] = float4(OutX, OutY, OutZ, Tumble);
    Samples[2 * ChipIndex + 1] = float4(Roll, Crumble, Impact, 1.0f);
}
