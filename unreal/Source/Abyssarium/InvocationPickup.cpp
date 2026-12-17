#include "InvocationPickup.h"
#include "InvocationInventory.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
AInvocationPickup::AInvocationPickup() {
 Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
 RootComponent=Mesh;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 if(Cube.Succeeded()) Mesh->SetStaticMesh(Cube.Object);
 Mesh->SetRelativeScale3D(FVector(.15f));
 Mesh->SetCollisionProfileName(TEXT("BlockAll"));
}
void AInvocationPickup::Interact_Implementation(AActor* InstigatorActor) {
 if(!IsValid(InstigatorActor)) return;
 auto* Inventory=InstigatorActor->FindComponentByClass<UInvocationInventory>();
 if(Inventory && Inventory->Add(IngredientId,Count)) Destroy();
}
