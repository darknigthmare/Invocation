#include "InvocationInventory.h"
#include "InvocationCatalogSubsystem.h"
#include "Engine/World.h"
#include "Engine/GameInstance.h"
bool UInvocationInventory::ValidId(const FString& Id) const {
 auto* World=GetWorld();
 auto* GI=World?World->GetGameInstance():nullptr;
 auto* Catalog=GI?GI->GetSubsystem<UInvocationCatalogSubsystem>():nullptr;
 return Catalog && Catalog->HasId(TEXT("ingredients"),Id);
}
int32 UInvocationInventory::Quantity(const FString& Id) const { return Items.FindRef(Id); }
bool UInvocationInventory::Add(const FString& Id,int32 Count) {
 if(Count<=0 || !ValidId(Id) || Quantity(Id)>MAX_int32-Count) return false;
 Items.Add(Id,Quantity(Id)+Count);
 return true;
}
bool UInvocationInventory::TransferTo(UInvocationInventory* Target,const FString& Id,int32 Count) {
 if(!IsValid(Target)||Target==this||Count<=0||Quantity(Id)<Count) return false;
 if(!Target->Add(Id,Count)) return false;
 const int32 Remaining=Quantity(Id)-Count;
 if(Remaining==0) Items.Remove(Id); else Items.Add(Id,Remaining);
 return true;
}

bool UInvocationInventory::Consume(const TMap<FString,int32>& Required) {
 if(Required.IsEmpty()) return false;
 for(const auto& Pair:Required) if(Pair.Value<=0 || !ValidId(Pair.Key) || Quantity(Pair.Key)<Pair.Value) return false;
 for(const auto& Pair:Required) {
  const int32 Remaining=Quantity(Pair.Key)-Pair.Value;
  if(Remaining==0) Items.Remove(Pair.Key); else Items.Add(Pair.Key,Remaining);
 }
 return true;
}

bool UInvocationInventory::Transform(const TMap<FString,int32>& Inputs,const TMap<FString,int32>& Outputs,int32 Batches) {
 if(Batches<=0||Inputs.IsEmpty()||Outputs.IsEmpty()) return false;
 auto Pending=Items;
 for(const auto& P:Inputs) {
  const int64 N=static_cast<int64>(P.Value)*Batches;
  if(P.Value<=0||!ValidId(P.Key)||N>Pending.FindRef(P.Key)) return false;
  const int32 Left=Pending.FindRef(P.Key)-static_cast<int32>(N);
  if(Left==0) Pending.Remove(P.Key); else Pending.Add(P.Key,Left);
 }
 for(const auto& P:Outputs) {
  const int64 N=static_cast<int64>(P.Value)*Batches+Pending.FindRef(P.Key);
  if(P.Value<=0||!ValidId(P.Key)||N>MAX_int32) return false;
  Pending.Add(P.Key,static_cast<int32>(N));
 }
 Items=MoveTemp(Pending); return true;
}
