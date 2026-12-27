#pragma once

#include "CoreMinimal.h"
#include "ProceduralMeshComponent.h"
#include "InvocationSealComponent.generated.h"

class UMaterialInterface;

/** A single collision-free section for the 42 inlaid stones when no Niagara system is bound. */
UCLASS()
class ABYSSARIUM_API UInvocationSealComponent : public UProceduralMeshComponent
{
    GENERATED_BODY()

public:
    UInvocationSealComponent();
    void Configure(int32 Species, UMaterialInterface* Enamel);
    void Present(float Age, float Cue, bool bSoftFlashes, const FVector& CameraLocal);

private:
    TArray<FVector> Positions;
    TArray<FVector> Directions;
    TArray<FVector2D> Parameters;
    TArray<FColor> Pigments;
    TArray<int32> Faces;
};
