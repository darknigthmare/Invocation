#pragma once
#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "InvocationInteractable.generated.h"
UINTERFACE(BlueprintType)
class ABYSSARIUM_API UInvocationInteractable : public UInterface {
 GENERATED_BODY()
};
class ABYSSARIUM_API IInvocationInteractable {
 GENERATED_BODY()
public:
 UFUNCTION(BlueprintNativeEvent, BlueprintCallable, Category="Invocation|Interaction")
 void Interact(AActor* InstigatorActor);
};
