#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "InvocationRitualLibrary.h"
#include "InvocationManifestationWidget.generated.h"

class UTextBlock;

/** A native read-only fallback. A Widget Blueprint can supply its own layout and react to PhaseChanged. */
UCLASS(Blueprintable)
class ABYSSARIUM_API UInvocationManifestationWidget : public UUserWidget
{
    GENERATED_BODY()

public:
    void Present(FName Signature, const FInvocationRitualFrame& Frame, const FText& Caption);

    UFUNCTION(BlueprintImplementableEvent, Category="Invocation|Ritual")
    void PhaseChanged(FName Signature, const FInvocationRitualFrame& Frame, const FText& Label, const FText& Caption);

protected:
    virtual TSharedRef<SWidget> RebuildWidget() override;

private:
    UPROPERTY(Transient)
    TObjectPtr<UTextBlock> Readout;
};
