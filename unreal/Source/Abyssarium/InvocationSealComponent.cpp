#include "InvocationSealComponent.h"
#include "InvocationShardCloud.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"

namespace Glass = Abyssarium::Ritual::Glass;

UInvocationSealComponent::UInvocationSealComponent()
{
    SetMobility(EComponentMobility::Movable);
    SetCollisionEnabled(ECollisionEnabled::NoCollision);
    SetGenerateOverlapEvents(false);
    SetCanEverAffectNavigation(false);
    SetCastShadow(false);
    PrimaryComponentTick.bCanEverTick = false;
}

void UInvocationSealComponent::Configure(int32 Species, UMaterialInterface* Enamel)
{
    const FColor Base = Species == 3 ? FColor(66, 255, 222) :
        Species == 2 ? FColor(255, 170, 53) : FColor(255, 83, 34);
    const FLinearColor Hue = FLinearColor::FromSRGBColor(Base);
    const FLinearColor Accent = Species == 3 ? FLinearColor(.19f, .85f, 1.f) :
        Species == 2 ? FLinearColor(1.f, .28f, .19f) : FLinearColor(1.f, .53f, .125f);
    if (IsValid(Enamel))
    {
        if (auto* Instance = UMaterialInstanceDynamic::Create(Enamel, this))
        {
            Instance->SetVectorParameterValue(TEXT("Accent"), Accent);
            SetMaterial(0, Instance);
        }
    }

    constexpr int32 Num = Glass::Count * Glass::Corners;
    Positions.SetNumUninitialized(Num);
    Directions.SetNumUninitialized(Num);
    Parameters.SetNumUninitialized(Num);
    Pigments.Reset(Num);
    Faces.Reset(Num);
    for (const auto& Stone : Glass::BuildInlay())
    {
        for (const auto& V : Stone)
        {
            const FLinearColor Ink = (Hue * (1.f - V.Tint) + Accent * V.Tint) * (.24f + .87f * V.Tint);
            Pigments.Add(Ink.ToFColor(false));
            Faces.Add(Faces.Num());
        }
    }
}

void UInvocationSealComponent::Present(float Age, float Cue, bool bSoftFlashes, const FVector& CameraLocal)
{
    Glass::Cloud Cloud;
    Glass::Scatter(Cloud, Age, Cue, static_cast<float>(CameraLocal.X),
        static_cast<float>(CameraLocal.Y), bSoftFlashes ? .26f : 1.f);
    int32 I = 0;
    for (const auto& Stone : Cloud)
    {
        for (const auto& V : Stone)
        {
            Positions[I] = FVector(V.Position.X, V.Position.Y, V.Position.Z);
            Parameters[I++] = FVector2D(V.Edge, V.Alpha);
        }
    }
    for (int32 J = 0; J < I; J += 3)
    {
        const FVector A = Positions[J + 1] - Positions[J], B = Positions[J + 2] - Positions[J];
        FVector Normal = FVector::CrossProduct(B, A);
        if (!Normal.Normalize()) Normal = FVector::UpVector;
        Directions[J] = Directions[J + 1] = Directions[J + 2] = Normal;
    }
    const TArray<FProcMeshTangent> Empty;
    if (GetNumSections() == 0)
    {
        CreateMeshSection(0, Positions, Faces, Directions, Parameters, Pigments, Empty, false);
    }
    else
    {
        UpdateMeshSection(0, Positions, Directions, Parameters, Pigments, Empty);
    }
}
