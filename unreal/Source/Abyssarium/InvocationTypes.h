#pragma once
#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "InvocationTypes.generated.h"

UENUM(BlueprintType)
enum class EInvocationRig : uint8 {
 Biped, Quadruped, Floating, Arachnid, Serpentine, Flying, Amorphous, ArticulatedObject
};
USTRUCT(BlueprintType)
struct FIngredientProperties {
 GENERATED_BODY()
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Purity = 0;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Vitality = 0;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Corruption = 0;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Resonance = 0;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Volatility = 0;
};
UCLASS(BlueprintType)
class ABYSSARIUM_API UInvocationCreatureData : public UPrimaryDataAsset {
 GENERATED_BODY()
public:
 UPROPERTY(EditAnywhere, BlueprintReadOnly) FString ArchetypeId;
 UPROPERTY(EditAnywhere, BlueprintReadOnly) FString PackId = TEXT("CORE");
 UPROPERTY(EditAnywhere, BlueprintReadOnly) EInvocationRig Rig = EInvocationRig::Biped;
 UPROPERTY(EditAnywhere, BlueprintReadOnly) TSoftObjectPtr<USkeletalMesh> Mesh;
};
