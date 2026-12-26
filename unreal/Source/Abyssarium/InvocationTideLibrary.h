#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "InvocationTideLibrary.generated.h"

class UInvocationInventory;

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationTidePreview
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Tide") bool bReady = false;
    UPROPERTY(BlueprintReadOnly, Category="Tide") FString Error;
    UPROPERTY(BlueprintReadOnly, Category="Tide") FString Motif;
    UPROPERTY(BlueprintReadOnly, Category="Tide") FString Palette;
    UPROPERTY(BlueprintReadOnly, Category="Tide") FString Tail;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 Eyes = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 ScalePercent = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 StabilityPercent = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 Pollution = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 OpenIchorMlAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 OpenEctoplasmMlAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 SealedIchorAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 SealedEctoplasmAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Tide") int32 ObsidianAfter = 0;
};

UCLASS()
class ABYSSARIUM_API UInvocationTideLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Read-only. Use the same open vials as the Creuset and a 0..1000 integer stroke. */
    UFUNCTION(BlueprintPure, Category="Invocation|Tide")
    static FInvocationTidePreview PreviewTide(
        const UInvocationInventory* Inventory, int32 OpenIchorMl, int32 OpenEctoplasmMl,
        int32 IchorMl, int32 Turns, const TArray<FIntPoint>& Path);
};
