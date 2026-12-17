#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationInteractable.h"
#include "InvocationAlchemyStation.generated.h"
class UInvocationInventory;
class UStaticMeshComponent;
UCLASS()
class ABYSSARIUM_API AInvocationAlchemyStation : public AActor, public IInvocationInteractable {
 GENERATED_BODY()
public:
 AInvocationAlchemyStation();
 virtual void Interact_Implementation(AActor* InstigatorActor) override;
 UFUNCTION(BlueprintImplementableEvent) void OpenStation(AActor* Player);
 UFUNCTION(BlueprintCallable) bool Craft(const FString& RecipeId,int32 Batches);
 UPROPERTY(EditAnywhere,BlueprintReadWrite) FString StationType=TEXT("resonator");
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) TObjectPtr<UInvocationInventory> Inventory;
private:
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Mesh;
};
