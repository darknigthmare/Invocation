#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationInteractable.h"
#include "InvocationPickup.generated.h"
class UStaticMeshComponent;
UCLASS()
class ABYSSARIUM_API AInvocationPickup : public AActor, public IInvocationInteractable {
 GENERATED_BODY()
public:
 AInvocationPickup();
 virtual void Interact_Implementation(AActor* InstigatorActor) override;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FString IngredientId=TEXT("MIN-001");
 UPROPERTY(EditAnywhere,BlueprintReadOnly,meta=(ClampMin="1")) int32 Count=1;
private:
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Mesh;
};
